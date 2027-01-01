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
//   (Y) a reason typed in the form is saved with the answer;
//   (L) foldlook: one common course at a time with the local courses the build held; a later part of a sequence defaults to keep, a
//       first part to fold, and Honors and With Support have the one answer their rule gives; one row a course, and one course can differ;
//   (T) foldretire: the surest first; keeping an M-ID needs its reason;
//   (V) the job's items as a table: a local code opens its courses, grouped by the common subject of the card each sits on, the
//       button that opened them keeps the focus, and each score is the shared 0 to 100 bar;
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
const JOBREC = SRC[3].slice(SRC[3].indexOf("function jobRec("), SRC[3].indexOf("function jobPage("));
/* What the job's table recommends for an item, as it reads. */
const pick = (p, key) => { const r = Array.from(p.d.querySelectorAll("#ccol-job-table tr[data-job-item]")).find((e) => e.getAttribute("data-job-item") === key); return r ? txt(r.children[2]) : "no row " + key; };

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
const at = Date.UTC(2026, 11, 25, 17, 30, 0, 250), row = (ans, before) => K.rows(items[0], ans, before || null, at)[0];
const mv = row({ ruling: "move", to: ["Physics"], secondary: ["Chemistry"], conf: 95 }, { mid: "BIOL M1001", ruling: "unsure" });
check("(R) ⭐ the row is the Courses list's own: its key, its field, and what it replaces", mv.course_id === "_CCR_PROCEDURE_REQUEST::2026-12-25T17:30:00Z-BIOL_M1001" && mv.field === "ccr_procedure_request" && mv.value.mid === "BIOL M1001"
  && mv.value.discipline_was === "Biology" && mv.value.ruling === "move" && mv.value.to === "Physics" && mv.value.secondary.join() === "Chemistry" && mv.value.confidence === 95 && mv.value.before.ruling === "unsure" && mv.value.similar === false, JSON.stringify(mv));
check("(R) a keep names no subject, and an also list is saved as crosslist with one", row({ ruling: "keep" }).value.to === null && row({ ruling: "crosslist", to: ["Physics"] }).value.ruling === "crosslist" && row({ ruling: "crosslist", to: ["Physics"] }).value.to === "Physics");
check("(R) the row reads back as a ruling on that course", J.rules.ruled(RULE, J.rules.merge(RULE, [Object.assign({ at: "2026-12-25T17:30:00Z" }, mv.value)]), "BIOL M1001"));
check("(R) an answer that is no change, or names no subject, does not save", !!K.lacks(items[0], { ruling: "move", to: ["Biology"] }) && !!K.lacks(items[0], { ruling: "move", to: [] }) && !!K.lacks(items[0], { ruling: "split", to: ["Physics"] }) && !K.lacks(items[0], { ruling: "keep" }));
/* COBIx on #5482: the Courses list files an also list's subjects under also, with to empty, and an also list it cleared as an empty one. */
const mer = (r) => J.rules.merge(RULE, r), at1 = "2026-12-20T00:00:00Z", at2 = "2026-12-21T00:00:00Z";
check("(R) ⭐ an also list saved from the Courses list is said with its subjects, and one that was cleared rules nothing", K.said(items[0], { ruling: "crosslist", to: null, also: ["Physics", "Chemistry"] }).endsWith("and also list under Physics and Chemistry") && J.rules.ruled(RULE, mer([{ mid: "X", ruling: "crosslist", also: ["Physics"], to: null, at: at1 }]), "X") && !J.rules.ruled(RULE, mer([{ mid: "X", ruling: "crosslist", also: [], to: null, at: at1 }]), "X") && mer([{ mid: "X", ruling: "move", to: "Physics", at: at1 }, { mid: "X", ruling: "crosslist", also: [], to: null, at: at2 }]).by.X.ruling === "move");
check("(R) ⭐ a move cannot also list the course under the subject it moves to", !!K.lacks(items[0], { ruling: "move", to: ["Physics"], secondary: ["Physics"] }) && !K.lacks(items[0], { ruling: "move", to: ["Physics"], secondary: ["Chemistry"] }));

/* The page. live: the kb_curation rows; refuse: the save is turned down; dead: the live read fails. */
function mount(opt) {
  const jobId = opt.job || "misfile", at = (opt.list || "courses") + "/job/" + jobId;
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/" + at, runScripts: "dangerously" }), w = dom.window;
  const store = { cpl_team_pass: "phrase" }, sent = [], live = opt.live || [];
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const s = opt.signedOut ? null : { email: "reviewer@example.org", access_token: "t" };
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k", Authorization: "Bearer k" }, x || {}) };
  w.prompt = () => "needs a look";
  const job = (id, n) => ({ id, name: "Job " + id, card: "courses", pillar: "Curate", list: "sam", list_n: n, metric: "12 courses to rule on", order: { stage: 3, stage_name: "Courses" }, rank: {}, prompt: "COBI Courses bot, lightning round\nStart with: BIOL M1001.\nHolds: Nothing moves before the next re-mint." });
  const files = { "kb/status/priority_items.json": { generated_at: "2026-12-25T00:00:00Z", order_of_operations: { stages: [], gates: {}, cards: [] }, items: [job("misfile", 1), job("confirm", 2), job("doubt", 3), job("foldlook", 4), job("foldretire", 5), job("nosubj", 6), job("codes", 7)], card_items: [] },
    "kb/reference/misfile_held.json": HELD, "kb/reference/misfile_rulings.json": FILE, "kb/discipline_canonical_subj4.json": { disciplines: { Biology: { canonical_subj4: "BIOL" }, Chemistry: { canonical_subj4: "CHEM" }, Physics: { canonical_subj4: "PHYS" } } },
    "unified_courses_index.js": "window.UC=" + JSON.stringify(HELD.rows.map((r) => [r.mid, r.title, "BIOL", "Course"]).concat(opt.courses || [])) + ";" };
  Object.assign(files, opt.files || {});
  const answer = (ok, status, body) => Promise.resolve({ ok, status, headers: { get: () => null }, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body) });
  w.fetch = (url, o) => {
    const m = (o && o.method) || "GET", u = decodeURIComponent(String(url));
    if (/kb_curation/.test(u)) {
      sent.push({ m, u, body: o && o.body ? JSON.parse(o.body) : null });
      if (opt.meanwhile) opt.meanwhile(m, live);   /* someone else saves between this page's read and its write */
      /* The table's own rules: an insert that keeps what stands, or one that merges; a delete by field, course, time and owner. */
      const Q = new URL(String(url)).searchParams, set = (v) => (/^in\.\(/.test(v || "") ? v.slice(4, -1).split(/,(?=")|,(?=[a-z_0-9]+(?:,|$))/).map((x) => x.replace(/^"|"$/g, "").replace(/\\(.)/g, "$1")) : /^eq\./.test(v || "") ? [v.slice(3)] : null);
      if (m === "POST") {
        if (typeof opt.refuse === "function" ? opt.refuse(JSON.parse(o.body)) : opt.refuse) return answer(false, 403, { message: "no" });
        const keep = /ignore-duplicates/.test(o.headers.Prefer), out = [];
        JSON.parse(o.body).forEach((r) => {
          const old = live.filter((x) => x.course_id === r.course_id && x.field === r.field)[0];
          if (old && keep) return;
          if (old) Object.assign(old, r); else live.push(Object.assign({ reviewed_at: "2026-12-25T17:30:00Z" }, r));
          out.push(Object.assign({}, old || live[live.length - 1]));
        });
        return answer(true, 201, out);
      }
      const F = set(Q.get("field")), C = Q.get("course_id") || "", ids = set(C), T = set(Q.get("reviewed_at")), E = set(Q.get("reviewer_email"));
      const hit = live.filter((r) => (!F || F.indexOf(r.field) >= 0) && (!ids || ids.indexOf(r.course_id) >= 0) && (!/^like\./.test(C) || r.course_id.indexOf(C.slice(5).replace(/[*%]$/, "")) === 0) && (!T || T.indexOf(r.reviewed_at) >= 0) && (!E || !r.reviewer_email || E.indexOf(r.reviewer_email) >= 0));
      if (m === "PATCH") { hit.forEach((r) => Object.assign(r, JSON.parse(o.body))); return answer(true, 200, hit); }
      if (m === "DELETE") { hit.forEach((r) => live.splice(live.indexOf(r), 1)); return answer(true, 200, hit); }
      if (opt.dead && (/field=eq\.ccr_procedure_request/.test(u) || opt.job) && opt.dead(u)) return answer(false, 500, { message: "down" });
      return answer(true, 200, hit);
    }
    const j = files[u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0]];
    return j ? answer(true, 200, j) : answer(false, 404, "");
  };
  SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
  const d = w.document, $ = (q) => d.querySelector(q), key = (k) => $('#ccol-round [aria-keyshortcuts="' + k + '"]');
  const btn = (t) => Array.from(d.querySelectorAll("#ccol-round button, #ccol-round a")).filter((b) => txt(b).indexOf(t) === 0)[0];
  return { w, d, $, sent, live, key, btn, writes: () => sent.filter((x) => x.m !== "GET"), rows: () => d.querySelectorAll(".ccol-table:not(.ccol-jobt-table) tbody tr").length, said: () => txt($("#ccol-round [role=status]")), item: () => txt($("#ccol-round .ccol-ai-name")),
    press: async (b) => { if (!b) throw new Error("no such button: " + txt($("#ccol-round"))); b.click(); await settle(); }, pick: async (q, v) => { const e = $(q); e.value = v; e.dispatchEvent(new w.Event("change", { bubbles: true })); await settle(); },
    open: async () => { await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), at); await settle(); return true; }, all: () => txt($("#ccol-round")), line: () => txt($("#ccol-job-line")) };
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
  { const to = p.$("#ccol-round-to").value; check("(R) ⭐ the second-subject list leaves out the subject the course moves to", !!to && !Array.from(p.$("#ccol-round-also").options).some((o) => o.value === to) && p.$("#ccol-round-also").value === "Chemistry"); }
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
  check("(B) ⭐ at the end the next job, the skipped and those on hold are one press away", p.$("#ccol-round-job").getAttribute("href") === "#commons/lists/courses/job/confirm" && !!p.btn("Review skipped (9)") && !!p.btn("Review holds (1)"), txt(p.$("#ccol-round")));
  await p.press(p.btn("Review holds (1)"));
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

  /* (Y) The reason a person types repaints nothing, so the press has to read the form again (S879: it saved an empty reason). */
  const y = mount({}); await y.open();
  await y.press(y.key("c")); await y.pick("#ccol-round-to", "Chemistry");
  y.$("#ccol-round-why").value = "Its outline is a lab course"; y.$("#ccol-round-why").dispatchEvent(new y.w.Event("input", { bubbles: true })); await settle();
  await y.press(y.$(".ccol-round-form .ccol-next"));
  const typed = y.writes()[0] && JSON.parse(y.writes()[0].body[0].value);
  check("(Y) ⭐ a typed reason is saved with the answer", !!typed && typed.ruling === "move" && typed.to === "Chemistry" && typed.words === "Its outline is a lab course", JSON.stringify(typed));

  /* (C) confirm: one common subject at a time. A trailing w waits on a statewide filing and stays out. */
  const by = (rows) => ({ "kb/status/commons.json": { rows: [{ key: "course", facts: { to_confirm: { batch1_ids: ["BIOL M1001"], by_discipline: rows } } }] } });
  const SUBJ = [{ code: "CHEM", discipline: "Chemistry", cards: 2, courses: "CHEM M1001:55;CHEM M1002:65" }, { code: "PHYS", discipline: "Physics", cards: 1, courses: "PHYS M1001:90" }, { code: "BIOL", discipline: "Biology", cards: 4, batch1: 1, courses: "BIOL M1001:70;BIOL M1003:20w;BIOL M1002:40;BIOL M1004:72" }];
  const MORE = [["CHEM M1001", "General Chemistry", "CHEM", "Course"], ["CHEM M1002", "Organic Chemistry", "CHEM", "Course"], ["PHYS M1001", "Mechanics", "PHYS", "Course"]], CF = (o) => mount(Object.assign({ job: "confirm", files: by(SUBJ), courses: MORE }, o)), last = (q) => q.writes()[q.writes().length - 1];
  p = CF({ signedOut: true }); await p.open();
  check("(C) ⭐ the subject the next re-mint waits on leads, with what to judge it by, and a course waiting on a statewide filing stays out",
    p.item() === "BIOL Biology" && /3 courses wait for a confirm, 1 in the first batch\./.test(p.all()) && /BIOL M1001 Course 1, 70 of 100/.test(p.all()) && /BIOL M1002 Course 2, 40 of 100/.test(p.all()) && !/M1003/.test(p.all()), p.all());
  check("(C) ⭐ the list beside it shows that subject's courses", p.rows() === 3 && /3 rows, the courses under Biology that wait for a confirm\./.test(p.line()), p.rows() + " " + p.line());
  check("(C) the job's own list of subjects is left to the round", !p.$("#ccol-ai-items"));
  check("(C) ⭐ the table says Confirm beside the subject the page has now, with its confidence and no flag", /^Confirm BIOL ?Confidence \d+ of 100$/.test(pick(p, "BIOL")) && !p.$("#ccol-job-table .ccol-jobt-diff"), pick(p, "BIOL"));
  check("(C) signed out, a confirm waits for a sign-in", p.key("a").disabled && p.key("c").disabled && !p.writes().length);
  p = CF({}); await p.open(); await p.press(p.key("a"));
  let c1 = p.writes()[0];
  check("(C) ⭐ the first answer saves one row a course, full credit, for the first batch alone", p.writes().length === 1 && c1.body.length === 1 && c1.body[0].course_id === "BIOL M1001" && c1.body[0].field === "discipline" && c1.body[0].value === "Biology" && !!c1.body[0].reviewed_at, JSON.stringify(c1 && c1.body));
  check("(C) ⭐ it says so and goes on to the next subject, the more confident first", /^Confirmed BIOL Biology for 1 course\. The daily update puts it in the reference\.$/.test(p.said()) && p.item() === "PHYS Physics" && p.rows() === 1, p.said() + " | " + p.item());
  await p.press(p.key("s")); await p.press(p.key("s"));
  await p.press(p.btn("Next 1"));
  check("(C) ⭐ the subject's other courses come back as one item with part credit", p.item() === "BIOL Biology" && /2 courses wait for a confirm\./.test(p.all()) && !!p.btn("Save: confirm BIOL Biology for all 2 courses"), p.all().slice(0, 300));
  await p.press(p.key("a"));
  check("(C) and saves them as a confirm of many", last(p).body.map((r) => r.course_id + "=" + r.field).join() === "BIOL M1002=discipline_bulk_confirm,BIOL M1004=discipline_bulk_confirm", JSON.stringify(last(p).body));
  await p.press(p.key("u") || p.btn("Undo"));
  let u1 = last(p);
  check("(C) ⭐ Undo takes those rows back by the time they were saved, and the subject waits again", u1.m === "DELETE" && /field=eq\.discipline_bulk_confirm/.test(u1.u) && /reviewed_at=eq\.20\d\d-/.test(u1.u) && /reviewer_email=eq\.reviewer@example\.org/.test(u1.u) && p.live.length === 1 && p.item() === "BIOL Biology", u1.u + " " + p.live.length);
  await p.press(p.key("a")); p.live.filter((r) => r.course_id === "BIOL M1002")[0].reviewed_at = "2026-12-25T19:00:00Z"; await p.press(p.key("u") || p.btn("Undo"));
  check("(C) ⭐ a course saved again since then keeps its newer save", /^Undone for 1 of 2\. The others changed since, so they stay\.$/.test(p.said()) && p.live.some((r) => r.course_id === "BIOL M1002"), p.said());

  p = CF({}); await p.open(); await p.press(p.key("s")); await p.press(p.key("s"));
  p.live.push({ course_id: "CHEM M1001", field: "discipline", value: "Physics", reviewed_at: "2026-12-25T18:00:00Z", reviewer_email: "someone@example.org" });
  await p.press(p.key("a"));
  check("(C) ⭐ a course someone saved after the page opened keeps that save, and the page says so", last(p).body.map((r) => r.course_id).join() === "CHEM M1002" && /1 course already held a saved common subject and stayed as saved\./.test(p.said()) && p.live.filter((r) => r.course_id === "CHEM M1001").length === 1 && p.live.filter((r) => r.course_id === "CHEM M1001")[0].value === "Physics", p.said());
  p = CF({ live: [{ course_id: "BIOL M1001", field: "discipline", value: "Biology", reviewed_at: "2026-12-24T00:00:00Z" }] }); await p.open();
  check("(C) ⭐ a course confirmed since the file was built is left out as the round opens", p.item() === "PHYS Physics", p.item());
  p.live.push({ course_id: "PHYS M1001", field: "discipline_bulk_confirm", value: "Physics", reviewed_at: "2026-12-25T18:00:00Z" }); await p.press(p.key("a"));
  check("(C) ⭐ with every course saved meanwhile nothing is sent", !p.writes().length && /^Not saved: that course already holds a saved common subject\. That save stands\.$/.test(p.said()) && p.item() === "BIOL Biology" || p.item() === "CHEM Chemistry", p.said() + " | " + p.item());

  const big = Array.from({ length: 201 }, (_, n) => "PHYS M" + (2000 + n) + ":60").join(";");
  p = CF({ files: by([{ code: "PHYS", discipline: "Physics", courses: big }]), refuse: (b) => b.length === 1 }); await p.open(); await p.press(p.key("a"));
  check("(C) ⭐ a save that stops part way says how many are left and stays on the subject", /^Confirmed PHYS Physics for 200 courses\..*The save stopped part way, so 1 course was not saved\./.test(p.said()) && p.item() === "PHYS Physics" && /1 course waits for a confirm\./.test(p.all()), p.said());
  const heldPhys = { course_id: "_CCR_LIST::confirm::PHYS", field: "list_hold", value: JSON.stringify({ note: "ask first" }), reviewed_at: "2026-12-24T00:00:00Z" };
  p = CF({ live: [heldPhys], files: by([{ code: "PHYS", discipline: "Physics", courses: big }]), refuse: (b) => b.length === 1 && b[0].field !== "list_hold" }); await p.open();
  await p.press(p.btn("Review holds")); await p.press(p.key("a"));
  check("(C) ⭐ a save that stops part way leaves the subject's hold in place, on the page and in the table", /On hold: ask first\./.test(p.all()) && p.live.some((r) => r.field === "list_hold" && /ask first/.test(r.value)), p.all().slice(0, 260));

  p = CF({ files: by([{ code: "PHYS", discipline: "Physics", courses: "PHYS M1001:90;PHYS M1999:50" }]) }); await p.open();
  const line = (n, known) => p.w.CPL_COMMONS_JOBS.rounds.confirm.line({ open: Array.from({ length: n }, (_, i) => ({ id: "C" + i, conf: 50 })) }, null, Object.assign((id) => (id === "C0" && known ? "" : known ? "T" : ""), { known }));
  check("(C) ⭐ a course with no local course left is said, on its line and in the count, and none is called that before the list is in",
    /2 courses wait for a confirm\. The list shows 1\. No local course is under the other one now\./.test(p.all()) && /PHYS M1999 \(no local course is under it now\), 50 of 100/.test(p.all()) && line(3, true) === "3 courses wait for a confirm. The list shows 2. No local course is under the other one now." && line(3, false) === "3 courses wait for a confirm." && line(1, true) === "1 course waits for a confirm. No local course is under it now.", p.all().slice(0, 400) + " | " + line(1, true));

  p = CF({}); await p.open(); await p.press(p.key("c"));
  check("(C) Change asks which course, and offers no split", p.$("#ccol-round-course").options.length === 3 && !Array.from(p.$("#ccol-round-answer").options).some((o) => o.value === "split"));
  await p.pick("#ccol-round-course", "BIOL M1002"); await p.pick("#ccol-round-to", "Chemistry"); await p.press(p.key("a"));
  let w3 = last(p).body, v3 = JSON.parse(w3[0].value);
  check("(C) ⭐ Change moves one course as a ruling and its subject in one request, and the round stays on the subject", w3.length === 2 && v3.mid === "BIOL M1002" && v3.ruling === "move" && v3.to === "Chemistry" && v3.job === "confirm" && w3[1].course_id === "BIOL M1002" && w3[1].field === "discipline" && w3[1].value === "Chemistry" && p.item() === "BIOL Biology" && /2 courses wait/.test(p.all()), JSON.stringify(w3));
  await p.press(p.key("u") || p.btn("Undo"));
  check("(C) and Undo takes both back", !p.live.length && /3 courses wait/.test(p.all()), p.live.length + " " + p.all().slice(0, 160));
  p = CF({ dead: (u) => /discipline_bulk_confirm/.test(u) && !/course_id=in/.test(u) }); await p.open();
  check("(C) when the saved courses cannot be read as the round opens, it says so and each save still reads them", /could not be read/.test(p.all()), p.all().slice(-400));

  /* The first batch confirmed in full, as the file read on Dec 28, 2026: batch1_ids is an empty list, and the job goes on. */
  const allDone = (rows) => { const f = by(rows.map((r) => Object.assign({}, r, { batch1: 0 }))); f["kb/status/commons.json"].rows[0].facts.to_confirm.batch1_ids = []; return f; };
  p = CF({ files: allDone(SUBJ) }); await p.open();
  check("(C) ⭐ with the first batch confirmed in full the round goes on, the surest subject first, one way to confirm each", p.item() === "PHYS Physics" && !/first batch|two ways|re-mint waits/.test(p.all()) && !!p.btn("Save: confirm PHYS Physics for its 1 course"), p.all().slice(0, 300));
  await p.press(p.key("s")); await p.press(p.key("s")); await p.press(p.key("s"));
  check("(C) ⭐ at the batch's end the list beside it holds every course that waits, never no rows under a first batch", p.rows() === 6 && /: 6 rows, the courses that wait for a confirm\. /.test(p.line()), p.rows() + " " + p.line());
  p = CF({}); await p.open(); await p.press(p.key("s")); await p.press(p.key("s")); await p.press(p.key("s"));
  check("(C) while a first batch waits, the list at the batch's end is that batch", p.rows() === 1 && /: 1 row, the first batch, the courses the next content re-mint waits on\. /.test(p.line()), p.rows() + " " + p.line());
  p = CF({ files: allDone(SUBJ.map((r) => ({ code: r.code, discipline: r.discipline, cards: r.cards }))) }); await p.open();
  check("(C) ⭐ a file that names no course and no first batch leaves the whole list showing, with the job beside it", p.rows() === HELD.rows.length + MORE.length && /This list is not filtered\./.test(p.line()), p.rows() + " " + p.line());

  /* (D) doubt: the ruling and the subject that makes it land, in one request. */
  const DB = { "kb/ccr_doubt.json": { cards: [{ id: "BIOL M1001", title: "Course 1", discipline: "Biology", colleges: 3, members: 4, desc: [["Chemistry", 0.26], ["Biology", 0.24], ["Physics", 0.1]], votes: { Physics: 9 } }, { id: "BIOL M1002", title: "Course 2", discipline: "Biology", colleges: 1, members: 1, desc: [["Physics", 0.2], ["Biology", 0.6]] }] } }, DT = (o) => mount(Object.assign({ job: "doubt", files: DB }, o));
  p = DT({}); await p.open();
  check("(D) ⭐ the surer course first, with both subjects and each one's share, and no TOP vote", p.item() === "BIOL M1002 Course 2" && /Its description fits two subjects\. The closer one is first\./.test(p.all()) && !!p.btn("Save: keep in BIOL Biology") && !/vote|TOP/.test(p.all()), p.all().slice(0, 400));
  await p.press(p.key("s")); await p.press(p.key("a"));
  let d1 = last(p).body, dv = JSON.parse(d1[0].value);
  check("(D) ⭐ a move saves the ruling and the course's subject together", d1.length === 2 && dv.ruling === "move" && dv.to === "Chemistry" && dv.job === "doubt" && d1[1].field === "discipline" && d1[1].value === "Chemistry" && /takes its new number at the next re-mint/.test(p.said()), JSON.stringify(d1));
  p = DT({ live: [{ course_id: "BIOL M1002", field: "cross_listed_disciplines", value: "Sign Language, American", reviewed_at: "2026-12-01T00:00:00Z" }], files: Object.assign({}, DB, { "kb/discipline_canonical_subj4.json": { disciplines: { Biology: {}, Chemistry: {}, "Sign Language, American": {} } } }) }); await p.open();
  await p.press(p.key("c")); await p.pick("#ccol-round-answer", "crosslist"); await p.pick("#ccol-round-to", "Chemistry"); await p.press(p.key("a"));
  let d2 = last(p).body, av = JSON.parse(d2[0].value);
  check("(D) ⭐ an also list keeps the second subject already there, comma and all, and confirms the home", d2.length === 3 && av.also.join("|") === "Sign Language, American|Chemistry" && av.also_was.join("|") === "Sign Language, American" && d2[1].value === "Sign Language, American, Chemistry" && d2[2].field === "discipline" && d2[2].value === "Biology", JSON.stringify(d2));
  await p.press(p.key("u") || p.btn("Undo"));
  check("(D) ⭐ Undo files the earlier also list again and takes the rest back", p.live.length === 1 && p.live[0].value === "Sign Language, American", JSON.stringify(p.live));
  p = DT({ live: [{ course_id: "BIOL M1002", field: "cross_listed_disciplines", value: "Physics", reviewed_at: "2026-12-01T00:00:00Z" }] }); await p.open();
  await p.press(p.key("c")); await p.pick("#ccol-round-answer", "crosslist"); await p.pick("#ccol-round-to", "Chemistry"); await p.press(p.key("a"));
  p.live.forEach((r) => { if (r.field === "discipline") { r.value = "Chemistry"; r.reviewed_at = "2026-12-25T19:00:00Z"; } });
  await p.press(p.key("u") || p.btn("Undo"));
  check("(D) ⭐ when part of a save changed since, Undo leaves the also list as it is now", /^Undone for 1 of 2\./.test(p.said()) && p.live.some((r) => r.field === "cross_listed_disciplines" && r.value === "Physics, Chemistry"), p.said() + JSON.stringify(p.live));
  p = DT({}); await p.open(); p.live.push({ course_id: "BIOL M1002", field: "discipline", value: "Physics", reviewed_at: "2026-12-25T18:00:00Z" }); await p.press(p.key("a"));
  check("(D) ⭐ a subject someone saved meanwhile stops the press and stands", !p.writes().length && /^Not saved: Physics was saved as the common subject of BIOL M1002 after this page opened\. That save stands\.$/.test(p.said()) && p.item() === "BIOL M1001 Course 1", p.said());

  {
  /* (S) codes: one local subject code at one college. */
  const COLS = ["code", "printed_name", "common", "common_source", "common_confidence", "title_state", "credit_courses"], blank = [null, null, null, "printed"];
  const LT = { columns: COLS, colleges: [
    { college: "A College", slug: "a", rows: [["BI", "Biology Studies"].concat(blank, 12), ["GS", "Gunsmithing", "CHEM", "subject_map", null, "printed", 5], ["OK", "Okay", "BIOL", "statewide_filing", null, "printed", 9], ["NO", "Not One", null, null, null, "not_a_subject", 4]] },
    { college: "B College", slug: "b", rows: [["BI", "Biology Studies"].concat(blank, 7), ["GS", "Gender Studies"].concat(blank, 3)] },
    { college: "C College", slug: "c", rows: [["BI", "Biology Studies"].concat(blank, 2)] }] };
  const rec = (code, to, n) => ({ code, common: { code: to, confidence: n, why: "The title names it." } });
  const RECS = { colleges: [{ slug: "a", rows: [rec("BI", "BIOL", 95)] }, { slug: "b", rows: [rec("BI", "BIOL", 91), rec("GS", "PHYS", 60)] }, { slug: "c", rows: [rec("BI", "BIOL", 93)] }] };
  const CALLS = { codes: [{ code: "GS", recommend: { common: "CHEM", confidence: 0.4 }, titles: ["Rifle Repair"], local_titles: [["Gunsmithing", ["A College"]], ["Gender Studies", ["B College"]]] }, { code: "OK", filing: { common: "BIOL" } }] };
  const id = (slug, code) => "SUBJ:" + slug + "|" + code + "|credit", F2 = "subject_decision", T0 = "2026-12-24T01:00:00Z";
  const saved = (slug, code, v) => ({ course_id: id(slug, code), field: F2, value: JSON.stringify(v), reviewed_at: T0, reviewer_email: "x@example.org" });
  const SF = (o) => Object.assign({ job: "codes", list: "subjects", files: { "kb/status/local_subject_titles.json": LT, "kb/status/local_subject_recommendations.json": RECS, "kb/status/statewide_subject_codes.json": CALLS } }, o || {});
  const at2 = (q, slug, code) => { const r = q.live.filter((x) => x.course_id === id(slug, code) && x.field === F2)[0]; return r ? r.value : null; }, val = (q, slug, code) => JSON.parse(at2(q, slug, code) || "{}");
  p = mount(SF()); await p.open();
  check("(S) ⭐ one code at one college at a time, with that college's own pick, its confidence and its reason", p.item() === "BI, A College" && /Printed as Biology Studies\. 12 credit courses\./.test(p.all()) && /95/.test(p.all()) && !/9[13]/.test(p.all()) && /File it under BIOL Biology\. The title names it\./.test(p.all()), p.all().slice(0, 400));
  check("(S) ⭐ what is settled stays out: a statewide filing, and a code marked as no subject", /5 local codes wait/.test(p.all()), p.all().slice(0, 90));
  check("(S) ⭐ the page says curated, never settled (Sam, 2026-12-18)", !/settled/i.test(p.d.getElementById("commons-root").textContent) && /no curated common subject$/.test(require("../commons_jobs.js").JOBS.codes.name));
  const order = []; for (let i = 0; i < 3; i++) { order.push(p.item()); await p.press(p.key("s")); }
  check("(S) ⭐ the surer first, then the college with the most courses", order.join(" | ") === "BI, A College | BI, B College | BI, C College" && p.item() === "GS, B College", order.join(" | ") + " | " + p.item());
  check("(S) ⭐ what the same letters mean at other colleges stands beside it", /Other names for this code at other colleges:.*Gunsmithing \(A College\)/.test(p.all()), p.all().slice(0, 300));

  const title = saved("a", "BI", { local_title: "Bio", source_url: "https://a.example/bio" }), other = saved("c", "BI", { common_code: "PHYS" });
  p = mount(SF({ live: [Object.assign({}, title), Object.assign({}, other)] })); await p.open();
  check("(S) ⭐ a college with a saved common subject has left the round; one with only a title has not", /4 local codes wait/.test(p.all()) && p.item() === "BI, A College" && /Named Bio by a person\. 12 credit courses\./.test(p.all()), p.all().slice(0, 200));
  await p.press(p.key("a"));
  check("(S) ⭐ the page says where it landed, at that college alone", /^Saved: BI at A College is under BIOL Biology\. The daily update carries it\.$/.test(p.said()) && at2(p, "b", "BI") === null && at2(p, "c", "BI") === other.value && p.item() === "BI, B College", p.said());
  await p.press(p.key("a"));
  let W = p.writes(), a2 = val(p, "a", "BI"), b2 = val(p, "b", "BI");
  check("(S) ⭐ a save changes the title's row only while it is still the row the page read, and adds a new row where none stood", W.length === 2 && W[0].m === "PATCH" && W[0].u.indexOf("reviewed_at=eq." + T0) > 0 && W[1].m === "POST" && W[1].body.length === 1, JSON.stringify(W.map((x) => x.m + " " + x.u)));
  check("(S) ⭐ each row says what it filed, how sure its own college's pick was and what stood before; the saved title stays", b2.common_code === "BIOL" && b2.via === "cc-round" && b2.confidence === 91 && b2.before === null && a2.common_code === "BIOL" && a2.confidence === 95 && a2.local_title === "Bio" && a2.source_url === "https://a.example/bio" && a2.before === title.value, JSON.stringify([a2, b2]));
  await p.press(p.key("u")); await p.press(p.key("u"));
  check("(S) ⭐ Undo takes the added row back and gives the title's row its earlier value", at2(p, "b", "BI") === null && at2(p, "a", "BI") === title.value && at2(p, "c", "BI") === other.value && p.item() === "BI, A College" && /Undone/.test(p.said()), JSON.stringify(p.live) + p.said());

  p = mount(SF({ live: [Object.assign({}, title)], meanwhile: (m, live) => { if (m === "PATCH") Object.assign(live.filter((x) => x.course_id === id("a", "BI"))[0], { value: '{"common_code":"CHEM"}', reviewed_at: "2026-12-25T17:59:00Z" }); } })); await p.open();
  await p.press(p.key("a"));
  check("(S) ⭐ an answer someone saves at that moment stands, and the page says so", val(p, "a", "BI").common_code === "CHEM" && /^Not saved: someone saved an answer for BI at A College just now\. It stands\.$/.test(p.said()), JSON.stringify(p.live) + p.said());

  /* A hold saved when one item stood for every college that prints the code so. */
  const keep = (key, note) => ({ course_id: "_CCR_LIST::codes::" + key, field: "list_hold", value: note ? JSON.stringify({ note }) : "", reviewed_at: T0 });
  p = mount(SF({ live: [keep("BI, Biology Studies", "ask the college"), keep("GS, A College", "later")] })); await p.open();
  check("(S) ⭐ a hold on a code and its name still holds it at each college, and a hold on one college's code holds that one", p.item() === "GS, B College" && /1 local code waits\. 4 on hold\./.test(p.all()), p.all().slice(0, 200));
  p = mount(SF({ live: [keep("BI, Biology Studies", "ask the college"), keep("BI, B College", "")] })); await p.open();
  check("(S) ⭐ and lifting it at one college leaves it at the others", p.item() === "BI, B College" && /3 local codes wait\. 2 on hold\./.test(p.all()), p.all().slice(0, 200));

  const find = async (q, w) => { const e = q.$("#ccol-find"); e.value = w; e.form.dispatchEvent(new q.w.Event("submit", { bubbles: true, cancelable: true })); await settle(); };
  p = mount(SF({ live: [Object.assign({}, other)] })); await p.open();
  await find(p, "gs");
  check("(S) ⭐ Find a local code brings up every college that uses it, each with where it stands", /Item 1 of 2 for gs\./.test(p.all()) && p.item() === "GS, B College" && /Printed as Gender Studies\. 3 credit courses, no common subject yet\./.test(p.all()) && (await p.press(p.key("s")), p.item()) === "GS, A College" && /Printed as Gunsmithing\. 5 credit courses, under CHEM Chemistry, the subject map\./.test(p.all()), p.all().slice(0, 400));
  await find(p, "zz");
  check("(S) a code nobody uses says so, and the box keeps the cursor", p.said() === "No local code with credit courses starts with zz." && p.d.activeElement.id === "ccol-find", p.said());
  await find(p, "OK");
  check("(S) ⭐ a settled code opens too, with what settled it", p.item() === "OK, A College" && /under BIOL Biology, the statewide list\./.test(p.all()) && /File it under BIOL Biology\. A person filed it statewide\./.test(p.all()), p.all().slice(0, 300));
  await p.press(p.key("c")); await p.pick("#ccol-round-to", "Physics"); await p.press(p.key("a"));
  check("(S) ⭐ and can be corrected for that college", val(p, "a", "OK").common_code === "PHYS" && /Saved: OK at A College is under PHYS Physics\./.test(p.said()), p.said());
  /* COBIx on #5494: the same code looked up right after its save. */
  await find(p, "OK");
  check("(S) ⭐ looked up again after its save, a code shows the answer just saved, and offers that one first", /9 credit courses, under PHYS Physics, a person’s save\./.test(p.all()) && txt(p.key("a")) === "Save: file it under PHYS Physics" && /A person saved it for this college\./.test(p.all()), p.all().slice(0, 400));
  await p.press(p.key("c")); await p.pick("#ccol-round-to", "Chemistry"); await p.press(p.key("a"));
  check("(S) ⭐ and can be changed again at once", val(p, "a", "OK").common_code === "CHEM" && /at A College is under CHEM Chemistry\./.test(p.said()), p.said());
  await p.press(p.key("u")); await find(p, "OK");
  check("(S) ⭐ an Undo shows there too", val(p, "a", "OK").common_code === "PHYS" && /9 credit courses, under PHYS Physics, a person’s save\./.test(p.all()), p.all().slice(0, 400));
  await find(p, "BI, C College");
  check("(S) a person's saved answer shows as one", /Item 1 of 1 for BI, C College\./.test(p.all()) && /2 credit courses, under PHYS Physics, a person’s save\./.test(p.all()), p.all().slice(0, 400));
  await p.press(p.key("c")); await p.pick("#ccol-round-to", "Biology"); await p.press(p.key("a"));
  check("(S) ⭐ looked up on purpose, a saved answer can be changed, and its row holds what it was", val(p, "c", "BI").common_code === "BIOL" && val(p, "c", "BI").before === other.value && /BI at C College is under BIOL Biology\./.test(p.said()), JSON.stringify(val(p, "c", "BI")) + p.said());
  await p.press(p.key("u"));
  check("(S) ⭐ Undo gives it back", at2(p, "c", "BI") === other.value && at2(p, "a", "BI") === null, JSON.stringify(p.live));
  p.live.filter((x) => x.course_id === id("c", "BI"))[0].value = '{"common_code":"CHEM"}'; await p.press(p.key("c")); await p.pick("#ccol-round-to", "Biology"); await p.press(p.key("a"));
  check("(S) ⭐ but not when it changed after the page showed it", val(p, "c", "BI").common_code === "CHEM" && /Not saved: that college has a saved answer for this code already\. It stands\./.test(p.said()), p.said());
  await p.press(p.$("#ccol-find-back"));
  check("(S) ⭐ going back reads the list and its saves afresh", !p.$("#ccol-find-back") && /4 local codes wait/.test(p.all()) && p.item() === "BI, A College", p.all().slice(0, 120));
  /* (S2) a code's two other answers: its name, corrected, and not a subject. */
  const typed = async (q, words) => { const n = q.$("#ccol-round-name"); n.value = words; n.dispatchEvent(new q.w.Event("input", { bubbles: true })); await q.press(q.$(".ccol-round-form .ccol-next")); };
  p = mount(SF({ live: [Object.assign({}, title), Object.assign({}, other)] })); await p.open(); await p.press(p.key("c"));
  check("(S2) the form offers three answers, the subject first", Array.from(p.$("#ccol-round-answer").options).map((o) => o.value).join() === "move,name,none" && p.$("#ccol-round-answer").value === "move" && !p.$("#ccol-round-name"));
  await p.pick("#ccol-round-answer", "name");
  check("(S2) a corrected name starts from the name on file, and an unchanged one saves nothing", p.$("#ccol-round-name").value === "Bio" && !p.$("#ccol-round-to") && /^Its name at this college$/.test(txt(p.$("#ccol-round-name").parentNode)));
  await p.press(p.$(".ccol-round-form .ccol-next"));
  check("(S2) and the page says so", p.writes().length === 0 && /That is its name already\./.test(p.said()), p.said());
  await typed(p, " ");
  check("(S2) nor does an empty one", p.writes().length === 0 && /Type its name\./.test(p.said()), p.said());
  await typed(p, "  Marine   Biology ");
  let nA = val(p, "a", "BI");
  check("(S2) ⭐ a name is saved as it was typed, on that college's own row, with no subject; what the row held stays", nA.local_title === "Marine Biology" && !("common_code" in nA) && nA.via === "cc-round" && nA.source_url === "https://a.example/bio" && nA.before === title.value && at2(p, "b", "BI") === null && at2(p, "c", "BI") === other.value, JSON.stringify(nA));
  check("(S2) ⭐ the code comes straight back under that name, for its common subject", p.item() === "BI, A College" && /Named Marine Biology by a person\. 12 credit courses\./.test(p.all()) && /BI at A College is named Marine Biology\./.test(p.said()), p.all().slice(0, 200) + " " + p.said());
  await p.press(p.key("a")); nA = val(p, "a", "BI");
  check("(S2) ⭐ the subject then joins the name in the same row", nA.common_code === "BIOL" && nA.local_title === "Marine Biology" && p.item() === "BI, B College", JSON.stringify(nA));
  await p.press(p.key("u")); await p.press(p.key("u"));
  check("(S2) ⭐ two Undos put the row back as it was", at2(p, "a", "BI") === title.value && p.item() === "BI, A College" && /Named Bio by a person/.test(p.all()), at2(p, "a", "BI") + p.item());

  p = mount(SF({ live: [saved("a", "BI", { local_title: "Marine Biology" })] })); await p.open();
  check("(S2) ⭐ a name saved since the daily update shows in place of the printed one, at that college alone", /Named Marine Biology by a person\./.test(p.all()) && (await p.press(p.key("s")), p.item()) === "BI, B College" && /Printed as Biology Studies\./.test(p.all()), p.all().slice(0, 260));

  p = mount(SF({ live: [Object.assign({}, title), Object.assign({}, other)] })); await p.open(); await p.press(p.key("c")); await p.pick("#ccol-round-answer", "none");
  check("(S2) not a subject needs nothing more", /mark it as not a subject/.test(txt(p.$(".ccol-round-form .ccol-next"))) && !p.$("#ccol-round-to") && !p.$("#ccol-round-name"));
  await p.press(p.$(".ccol-round-form .ccol-next")); nA = val(p, "a", "BI");
  check("(S2) ⭐ it clears the saved name, which the daily update would read as a subject, and keeps it for Undo", nA.not_a_subject === true && !("local_title" in nA) && !("common_code" in nA) && nA.before === title.value && at2(p, "b", "BI") === null && at2(p, "c", "BI") === other.value, JSON.stringify(nA));
  check("(S2) the code leaves the round, and the page says so", p.item() === "BI, B College" && /BI at A College is marked as not a subject\./.test(p.said()), p.said());
  await p.press(p.key("u"));
  check("(S2) ⭐ Undo brings the name back", at2(p, "a", "BI") === title.value && p.item() === "BI, A College");
  await find(p, "BI, C College"); await p.press(p.key("c")); await p.pick("#ccol-round-answer", "none"); await p.press(p.$(".ccol-round-form .ccol-next"));
  const c2 = val(p, "c", "BI");
  check("(S2) ⭐ looked up on purpose, a code with a saved common subject loses it too, and Undo brings it back", c2.not_a_subject === true && !("common_code" in c2) && c2.before === other.value, JSON.stringify(c2));
  await p.press(p.key("u"));
  check("(S2) and the page puts it back", at2(p, "c", "BI") === other.value, at2(p, "c", "BI"));
  p = mount(SF({ live: [saved("c", "BI", { not_a_subject: true, common_code: "CHEM" })] })); await p.open();
  await find(p, "BI, C College"); await p.press(p.key("c")); await p.pick("#ccol-round-answer", "none"); await p.press(p.$(".ccol-round-form .ccol-next"));
  check("(S2) ⭐ an old row marked as not a subject that still holds a common subject is cleaned, not left as it is", val(p, "c", "BI").not_a_subject === true && !("common_code" in val(p, "c", "BI")), at2(p, "c", "BI"));

  /* (S3) the codes whose own name points to another common subject: the same saves, two readings each. */
  const row = (code, name, common, from, n) => [code, name, common, from, null, "catalog", n];
  const LT3 = { columns: COLS, colleges: ["a", "b", "c"].map((x) => ({ college: x.toUpperCase() + " College", slug: x, rows: [row("AST", "Star Watching", "PHYS", "subject_map", 5)] }))
    .concat([{ college: "Z College", slug: "z", rows: [row("AL", "Star Watching", "CHEM", "statewide_filing", 27)] }]) };
  const N = (live) => SF({ job: "codenames", live: live || [], files: { "kb/status/local_subject_titles.json": LT3, "kb/status/local_subject_recommendations.json": RECS, "kb/status/statewide_subject_codes.json": CALLS } });
  p = mount(N()); await p.open();
  check("(S3) ⭐ the page shows the code with both readings and their reasons", p.item() === "AL, Z College" && /Printed as Star Watching\. 27 credit courses\./.test(p.all()) && /The first is where its name points, the second where it sits now\./.test(p.all()) && /3 colleges file this name under PHYS Physics, and 1 under CHEM/.test(p.all()) && /One statewide answer for the letters AL puts it there/.test(p.all()) && p.all().indexOf("Physics") < p.all().indexOf("puts it there"), p.item() + " " + p.all().slice(0, 500));
  await p.press(p.key("a"));
  check("(S3) ⭐ the first reading files it where its name points, at that college alone", val(p, "z", "AL").common_code === "PHYS" && p.live.length === 1 && /AL at Z College is under PHYS Physics\./.test(p.said()), JSON.stringify(p.live) + p.said());
  await p.press(p.key("u"));
  check("(S3) Undo takes it back", at2(p, "z", "AL") === null && p.item() === "AL, Z College", JSON.stringify(p.live) + p.item());
  await p.press(Array.from(p.d.querySelectorAll(".ccol-ai-acts button")).filter((b) => /CHEM/.test(b.textContent))[0]);
  check("(S3) ⭐ the second keeps it where it sits, as a person's answer", val(p, "z", "AL").common_code === "CHEM" && /is under CHEM Chemistry\./.test(p.said()), JSON.stringify(p.live) + p.said());
  p = mount(N([])); await p.open(); await p.press(p.key("c")); await p.pick("#ccol-round-answer", "name"); await typed(p, "Stars");
  check("(S3) ⭐ a name corrected brings the code right back for its common subject, which is still the wrong one (COBIx on #5521)", (val(p, "z", "AL") || {}).local_title === "Stars" && p.item() === "AL, Z College" && /Named Stars by a person\./.test(p.all()) && /Save: file it under PHYS Physics/.test(txt(p.key("a"))), JSON.stringify(p.live) + " | " + p.item() + " | " + p.said());
  p = mount(N([saved("z", "AL", { common_code: "CHEM" })])); await p.open();
  check("(S3) ⭐ a code a person answered since the daily update has left the round", p.item() !== "AL, Z College", p.item());

  /* (S4) COBIx on #3358: the letters APTE are telecommunications at Chabot and applied technology at Santa Rosa. The rows are the files' own of 2027-01-01,
     with Chabot's code open. */
  const own = { code: "APTE", common: { code: "INDT", discipline: "Industrial Technology", confidence: 94, from: "own_courses", why: "7 of 10 of its courses with an M-ID sit under INDT." } };
  const wide = { code: "APTE", colleges: [["Santa Rosa Junior College", 19], ["Chabot College", 10]], titles: ["3D Animation: Visual Effects and Compositing"], local_titles: [["Applied Technology", ["Santa Rosa Junior College"]], ["Apprenticeship: Telecommunications", ["Chabot College"]]],
    filing: null, credit_call: null, recommend: { common: "MULT", discipline: "Multimedia", confidence: 0.859, why: "33% of 6 peer votes say MULT; the course titles read most like MULT" } };
  const mids = [["INDT", 7], ["ITIS", 2], ["WEXP", 1]].flatMap(([s, k]) => Array.from({ length: k }, (_, i) => [s + i, "Course " + s + i, s + " M10" + String(i + 10), s]));
  const AP = (picks, call, common) => SF({ files: { "kb/discipline_canonical_subj4.json": { disciplines: { "Industrial Technology": { canonical_subj4: "INDT" }, "Multimedia": { canonical_subj4: "MULT" }, "Drafting/CADD": { canonical_subj4: "DRAF" } } },
    "kb/status/local_subject_titles.json": { columns: COLS, colleges: [{ college: "Chabot College", slug: "chabot", rows: [["APTE", "Apprenticeship: Telecommunications"].concat(common || [null, null, null], "catalog", 10)] }, { college: "Santa Rosa Junior College", slug: "srjc", rows: [["APTE", "Applied Technology", "DRAF", "cobi", 80, "catalog", 16]] }] },
    "kb/status/local_subject_recommendations.json": { colleges: [{ slug: "chabot", rows: picks }] }, "kb/status/statewide_subject_codes.json": { codes: [Object.assign({}, wide, call)] }, "kb/status/subject_courses/chabot.json": { columns: ["number", "title", "mid", "subject"], codes: { APTE: mids } } } });
  const line5 = (college, i) => txt(p.d.querySelector('#ccol-job-table tr[data-job-item="APTE, ' + college + '"]').children[i]), proof5 = () => Array.from(p.d.querySelectorAll("#ccol-job-table .ccol-jobt-ev li")).map(txt);
  p = mount(AP([own])); await p.open();
  check("(S4) ⭐ Chabot's APTE is recommended INDT, on 7 of its own 10 courses, and no word of Santa Rosa's MULT is on the page", line5("Chabot College", 2) === "INDT Industrial TechnologyConfidence 94 of 100" && /INDT 7 · ITIS 2 · WEXP 1/.test(line5("Chabot College", 1)) && proof5()[0] === "APTE, Chabot College: 7 of 10 of its courses with an M-ID sit under INDT" && !/MULT|3D Animation/.test(txt(p.$("#commons-root"))), line5("Chabot College", 2) + " | " + proof5().join(" | "));
  check("(S4) ⭐ the side panel's first answer is the table's", p.item() === "APTE, Chabot College" && txt(p.key("a")) === "Save: file it under INDT Industrial Technology" && /File it under INDT Industrial Technology\. 7 of 10 of its courses/.test(p.all()), p.all().slice(0, 300));
  check("(S4) ⭐ Santa Rosa's row keeps its own pick, its own confidence and its own reason", line5("Santa Rosa Junior College", 2) === "DRAF Drafting/CADDConfidence 80 of 100" && line5("Santa Rosa Junior College", 3) === "Same DRAFConfidence 80 of 100" && proof5()[1] === "APTE, Santa Rosa Junior College: COBI picked it for this code at this college", line5("Santa Rosa Junior College", 2) + " | " + proof5()[1]);
  p = mount(AP([])); await p.open(); await p.press(p.key("s"));
  check("(S4) ⭐ with no pick of its own the statewide one stands in, and both views say it is statewide", line5("Chabot College", 2) === "MULT MultimediaStatewideConfidence 86 of 100" && p.item() === "APTE, Chabot College" && /File it under MULT Multimedia\. Statewide, 33% of 6 peer votes say MULT/.test(p.all()) && !/Statewide/.test(line5("Santa Rosa Junior College", 2)), line5("Chabot College", 2) + " | " + p.all().slice(0, 300));
  p = mount(AP([], { filing: { common: "MULT" }, recommend: { common: "MULT", confidence: 1, why: "a person filed it statewide" } })); await p.open(); await find(p, "APTE, Chabot College");
  check("(S4) ⭐ a statewide filing the daily update kept from a college is no pick for it, and its form opens with nothing chosen", line5("Chabot College", 2) === "No recommendation" && !p.key("a").disabled && txt(p.key("a")) === "Save" && p.$("#ccol-round-to").value === "", line5("Chabot College", 2) + " | " + p.all().slice(0, 300));
  p = mount(AP([], { recommend: { common: "DRAF", confidence: 0.98, why: "43 of its 44 categorized noncredit courses are Short-term Vocational" }, credit_call: { common: "MULT", confidence: 0.9 } })); await p.open();
  check("(S4) ⭐ a code most colleges use for noncredit takes the call for its credit courses", /^MULT MultimediaStatewideConfidence 90 of 100$/.test(line5("Chabot College", 2)) && !/noncredit/.test(txt(p.$("#ccol-job-table"))), line5("Chabot College", 2));
  p = mount(AP([], null, ["INDT", "subject_map", null])); await p.open(); await find(p, "APTE, Chabot College");
  check("(S4) ⭐ where the subject map's statewide answer stands and the statewide pick is another, the panel offers both, and only the measured one has a bar", line5("Chabot College", 2) === "INDT Industrial TechnologyStatewide" && Array.from(p.d.querySelectorAll("#ccol-round .ccol-round-read")).map(txt).join(" | ") === "File it under INDT Industrial Technology. The subject map names it for this code at every college. | Confidence 86 of 100File it under MULT Multimedia. Statewide, 33% of 6 peer votes say MULT; the course titles read most like MULT."
    && /The first is where it sits now\./.test(p.all())
    && Array.from(p.d.querySelectorAll("style")).some((s) => s.textContent.indexOf(".ccol-round-read>:first-child:not(:last-child){flex:0 0 auto;}") >= 0), Array.from(p.d.querySelectorAll("#ccol-round .ccol-round-read")).map(txt).join(" | "));

  /* A code many colleges use: every one of them is found, and the table shows the ten the side panel works. */
  const MANY = Array.from({ length: 23 }, (_, i) => ({ college: "College " + String(i + 1).padStart(2, "0"), slug: "c" + i, rows: [["MA", "Mathematics", "BIOL", "person", null, "catalog", 50 - i]] }));
  p = mount(SF({ files: Object.assign(SF().files, { "kb/status/local_subject_titles.json": { columns: COLS, colleges: MANY } }) })); await p.open(); await find(p, "MA");
  const shown5 = () => Array.from(p.d.querySelectorAll("#ccol-job-table tr[data-job-item]")).map((r) => r.getAttribute("data-job-item").replace("MA, College ", "")).join();
  const ten5 = shown5(); check("(S4) ⭐ a code 23 colleges use finds all 23, ten at a time in both views", /Item 1 of 23 for MA\./.test(p.all()) && ten5 === "01,02,03,04,05,06,07,08,09,10", p.all().slice(0, 120) + " | " + ten5);
  for (let i = 0; i < 10; i++) await p.press(p.key("s"));
  await p.press(p.btn("Next 10"));
  check("(S4) ⭐ and the next ten follow in both", /Item 11 of 23 for MA\./.test(p.all()) && p.item() === "MA, College 11" && shown5() === "11,12,13,14,15,16,17,18,19,20", p.all().slice(0, 120) + " | " + shown5());

  /* (V) the same items as a table above the list. The course file names its columns, and a course with no card has a blank mid. */
  const course4 = (number, title, mid, subject) => [mid, title, number, subject || ""];
  const FILE4 = { college: "B College", slug: "b", columns: ["mid", "title", "number", "subject"], codes: { GS: [course4("30", "Independent Study", ""), course4("4", "Gender in Art", "ARTS M1009", "ARTS"), course4("10", "Gender and Power", "SOCI M1001", "SOCI"), course4("2", "Gender and Work", "WMST M1002", "SOCI"), course4("50", "Gender and Hotels", "HOSP 120")] } };
  p = mount(SF({ files: Object.assign({}, SF().files, { "kb/status/subject_courses/b.json": FILE4 }) })); await p.open();
  const line4 = (key) => p.d.querySelector('#ccol-job-table tr[data-job-item="' + key + '"]'), open4 = () => line4("GS, B College").querySelector(".ccol-jobt-open"), more4 = () => p.d.querySelector("#ccol-job-table .ccol-jobt-detail"), cell4 = (key, i) => txt(line4(key).children[i]);
  check("(V) ⭐ a local code says how its courses divide by the common subject of their cards, the largest group first, and the rest have no card yet, or a card with no common subject", /SOCI 2 · ARTS 1 · No card yet 1 · No common subject yet 1/.test(cell4("GS, B College", 1)) && !more4() && open4().getAttribute("aria-expanded") === "false", cell4("GS, B College", 1));
  check("(V) ⭐ the letters of a card's number never name its group: WMST M1002 is under SOCI today, and C-ID HOSP 120 under none (COBIx on #6179)", !/WMST|HOSP/.test(txt(p.$("#ccol-job-table"))), cell4("GS, B College", 1));
  check("(V) a group's count never wraps to a line of its own", /No card yet\u00a01( |$)/.test(line4("GS, B College").querySelector(".ccol-jobt-groups").textContent), JSON.stringify(line4("GS, B College").querySelector(".ccol-jobt-groups").textContent));
  const before4 = open4(); before4.focus(); before4.click(); await settle();
  check("(V) ⭐ Show courses opens them under those subjects, each with its count, in number order", !!more4() && Array.from(more4().querySelectorAll(".ccol-jobt-gh")).map(txt).join() === "SOCI (2),ARTS (1),No card yet (1),No common subject yet (1)"
    && Array.from(more4().querySelectorAll("li")).map(txt).join() === "GS 2 Gender and Work,GS 10 Gender and Power,GS 4 Gender in Art,GS 30 Independent Study,GS 50 Gender and Hotels", more4() && txt(more4()));
  check("(V) ⭐ the button that opened them keeps the focus, so Enter or Space closes them again (COBIx, #3358)", open4() !== before4 && p.d.activeElement === open4() && open4().getAttribute("aria-expanded") === "true", p.d.activeElement.tagName + "#" + p.d.activeElement.id);
  p.d.activeElement.click(); await settle();
  check("(V) ⭐ and it keeps it when they close", !more4() && p.d.activeElement === open4() && txt(open4()) === "Show courses", p.d.activeElement.tagName + "#" + p.d.activeElement.id);
  check("(V) each row's button has an id of its own, with no space in it", new Set(Array.from(p.d.querySelectorAll(".ccol-jobt-open")).map((e) => e.id)).size === p.d.querySelectorAll("#ccol-job-table tr[data-job-item]").length && !/\s/.test(open4().id) && !!open4().id, open4().id);
  check("(V) ⭐ a score is the shared 0 to 100 bar in both columns, never a bare number that reads as a count (Sam, 2026-11-24)", /^CHEM Chemistry ?Statewide ?Confidence 40 of 100$/.test(cell4("GS, A College", 2)) && /^Same CHEM ?Confidence 40 of 100$/.test(cell4("GS, A College", 3)), cell4("GS, A College", 2) + " | " + cell4("GS, A College", 3));
  check("(V) a pick that differs from the page carries the flag, in words for a screen reader, and one that agrees does not", !!line4("GS, B College").querySelector('.ccol-jobt-diff[role="img"][aria-label="Differs from page"]') && !line4("GS, A College").querySelector(".ccol-jobt-diff"));
  check("(V) no note explains the table (minimal labels, Sam, 2026-12-29)", !/Scores are out of 100|The flag marks|grouped by the common subject/.test(txt(p.$("#ccol-job-table"))), txt(p.$("#ccol-job-table")).slice(-160));
  const css4 = Array.from(p.d.querySelectorAll("style")).map((e) => e.textContent).join("\n"), rules4 = css4.match(/\.ccol-jobt[^{}]*\{[^}]*\}/g) || [];
  check("(V) ⭐ the table's colors are tokens, so the flag reads in dark too", rules4.length > 5 && !rules4.some((r) => /#[0-9a-f]{3,8}\b/i.test(r)) && rules4.some((r) => /\.ccol-jobt-diff\{[^}]*color:var\(--red-alert\)/.test(r))
    && ["CPL_Dashboard.html", "index.html"].every((f) => /--red-alert:\s*var\(--crimson\)/.test(fs.readFileSync(f, "utf8"))), rules4.filter((r) => /#[0-9a-f]{3,8}\b/i.test(r)).join(" "));
  }

  let pass = 0;
  /* (L) */
  const FO = (college, code, title, from, target, flags, cos) => ({ college, course: code, title, units: 3, from_mid: from, target, target_title: "Introduction to " + target, control_number: "CCC1", person_flags: flags, with_support: /Support/.test(flags), evidence: { catalog_description_vs_descriptor_cos: cos } });
  const done = (from, cos, t, m) => ({ college: "D College", course: "Z 1", title: "Old", from_mid: from, target: "ARTS 210", target_title: "Introduction to ARTS 210", evidence: { catalog_description_vs_descriptor_cos: cos, pattern_title_match: t, margin_over_second: m } });
  const LATER = "sequence part (II) vs single-course descriptor; different level / lab / sequence step";
  const FOLDS = { groups: { "ARTS 210": "Introduction to ARTS 210", "ARTS 215": "Painting Two", "ARTS 100": "Drawing", "ARTS 230": "Painting with Support", "BIOL 5": "Cells", "HIT 107": "Pharmacology", "HIT 200": "Coding", "MATH C1000": "Algebra" }, flagged_for_review: [FO("A College", "ART 2", "Painting II", "BIOL M1001", "ARTS 210", LATER, 0.9), FO("B College", "ART 12", "Painting II", "BIOL M1001", "ARTS 210", LATER, 0.1), FO("A College", "PHA 1", "Pharmacology I", "BIOL M1002", "HIT 107", "sequence part (I) vs single-course descriptor", 0.8),
    FO("A College", "SOC 1H", "Social Problems - Honors", "BIOL M1003", "SOCI 115", "Honors variant", 0.8), FO("A College", "MAT 1S", "Algebra with Support", "BIOL M1004", "MATH 150", "with Support / co-requisite variant", 0.95), { college: "A College", course: "", from_mid: "BIOL M1005", target: "ARTS 210" }],
    folded: [done("BIOL M1010", 0.2, 1, 1), done("BIOL M1010", 0.4, 1, 0.8), done("BIOL M1011", 0.6, 0.75, 0.1), done("BIOL M1012", 0.7, 1, 0.5)],
    emptied_mids: [{ mid: "BIOL M1011", title: "Doubtful", members_before: 1 }, { mid: "BIOL M1010", title: "Sure", members_before: 2 }] };
  const none = { rulings: [] }, FF = (o) => Object.assign({ files: { "kb/reference/cid_pattern_folds.json": FOLDS, "kb/reference/foldlook_rulings.json": none, "kb/reference/foldretire_rulings.json": none } }, o || {});
  const LK = J.rounds.foldlook, li = LK.items(FOLDS, null), at4 = (m) => li.filter((x) => x.key === m)[0];
  check("(L) ⭐ a later part stays though its description reads close, and a first part folds", at4("BIOL M1001").reads.map((r) => r.ruling + r.conf).join() === "keep83,fold17" && at4("BIOL M1002").reads[0].ruling === "fold", JSON.stringify(li.map((x) => [x.key, x.reads.map((r) => r.ruling + r.conf)])));
  check("(L) ⭐ Honors and With Support have one answer, by rule, and a row with a name missing is no item", ["BIOL M1003", "BIOL M1004"].every((m) => at4(m).reads.length === 1 && at4(m).reads[0].ruling === "keep" && at4(m).conf === 100 && /by rule/.test(at4(m).reads[0].why)) && li.length === 4);
  const byRule = LK.one(at4("BIOL M1003"), at4("BIOL M1003").open[0].id);
  check("(L) ⭐ a course held by rule offers only keep, and a fold on it is refused with the rule", byRule.answers.map((x) => x[0]).join() === "keep" && byRule.other === "keep" && /Honors.*by rule/.test(LK.lacks(byRule, { ruling: "fold" })) && !LK.lacks(byRule, { ruling: "keep" }) && !LK.lacks(at4("BIOL M1001"), { ruling: "fold" }));
  const FL = async (o) => { const m = mount(Object.assign({ job: "foldlook" }, FF(o))); await m.open(); while (m.item().indexOf("BIOL M1001") !== 0) await m.press(m.key("s")); return m; };
  p = await FL();
  check("(L) the course shows what it was held from, why, and its local courses", /Held from the fold into ARTS 210 Introduction to ARTS 210\. A fold is not a C-ID approval\./.test(p.all()) && /both are a later part of a sequence; both differ by level, lab or step/.test(p.all()) && /A College ART 2, Painting II \(3 units\)/.test(p.all()), p.all().slice(0, 500));
  await p.press(p.key("a"));
  let f1 = last(p).body, fv = JSON.parse(f1[0].value);
  check("(L) ⭐ one press saves one row a course, under the key the filed rulings use, and only adds", f1.length === 2 && f1[0].course_id === "_CID_FOLD_LOOK::A College|ART 2|BIOL M1001|ARTS 210" && f1[0].field === "cid_pattern_fold_look" && fv.ruling === "keep" && fv.from_mid === "BIOL M1001" && fv.control_number === "CCC1" && p.said() === "Saved: 2 courses stay in BIOL M1001.", p.said() + JSON.stringify(f1[0]));
  check("(L) the row reads back as a ruling on that course", J.rules.ruled(J.rules.jobs.foldlook, J.rules.merge(J.rules.jobs.foldlook, [Object.assign({ at: "2026-12-25T19:00:00Z" }, fv)]), "A College|ART 2|BIOL M1001|ARTS 210"));
  await p.press(p.btn("Undo"));
  check("(L) ⭐ Undo takes both rows back", p.live.length === 0 && p.item().indexOf("BIOL M1001") === 0, p.said());
  await p.press(p.key("c")); await p.pick("#ccol-round-course", "B College|ART 12|BIOL M1001|ARTS 210"); await p.press(p.$(".ccol-round-form .ccol-next"));
  check("(L) ⭐ one course takes its own answer, the other one, and the rest stay in hand", last(p).body.length === 1 && /B College\|ART 12/.test(last(p).body[0].course_id) && JSON.parse(last(p).body[0].value).ruling === "fold" && p.item().indexOf("BIOL M1001") === 0 && !!p.btn("Save: keep A College ART 2 in BIOL M1001"), p.all().slice(0, 400));
  /* Fold it into another C-ID (COBIx for Sam, 2026-12-26): all the courses in one press, or one of them. */
  p = await FL(); await p.press(p.key("c"));
  const into = () => p.$("#ccol-round-to"), said1 = () => p.$(".ccol-round-form .ccol-next").textContent;
  check("(L) ⭐ Change opens on another C-ID for both courses, own subject first, with no With Support group and not the one it was held from", p.$("#ccol-round-course").options[0].textContent === "Both courses" && p.$("#ccol-round-answer").value === "another"
    && Array.from(into().querySelectorAll("optgroup")).map((g) => g.label + ": " + Array.from(g.children).map((o) => o.value).join()).join(" | ") === "Same subject: ARTS 100,ARTS 215,BIOL 5 | Other subjects: HIT 107,HIT 200,MATH C1000", into() && into().textContent);
  check("(L) the letters it was held from come ahead of its own number's", LK.into.another.of(at4("BIOL M1002")).slice(0, 2).map((o) => o[0]).join() === "HIT 200,BIOL 5", LK.into.another.of(at4("BIOL M1002")).map((o) => o[0]).join());
  await p.press(p.$(".ccol-round-form .ccol-next"));
  check("(L) ⭐ with none chosen it asks for one and saves nothing", p.writes().length === 0 && p.said() === "Choose the C-ID it folds into." && said1() === "Save", p.said());
  await p.pick("#ccol-round-to", "ARTS 215");
  check("(L) the button says where both go", said1() === "Save: fold both courses into ARTS 215 Painting Two", said1());
  await p.press(p.$(".ccol-round-form .ccol-next"));
  const tv = last(p).body.map((r) => JSON.parse(r.value));
  check("(L) ⭐ each course saves the same fold row, under the group it was held from, with the C-ID a person named", tv.length === 2 && last(p).body[0].course_id === "_CID_FOLD_LOOK::A College|ART 2|BIOL M1001|ARTS 210"
    && tv.every((v) => v.ruling === "fold" && v.to === "ARTS 215" && v.target === "ARTS 210") && p.said() === "Saved: 2 courses fold into ARTS 215 Painting Two at the next build.", p.said() + JSON.stringify(tv));
  check("(L) read back, the saved row says where it went", LK.said(Object.assign({}, at4("BIOL M1001"), { open: at4("BIOL M1001").open.slice(0, 1) }), tv[0]) === "fold A College ART 2 into ARTS 215 Painting Two");
  await p.press(p.btn("Undo"));
  check("(L) ⭐ Undo takes both back", p.live.length === 0 && p.item().indexOf("BIOL M1001") === 0, p.said());
  await p.press(p.key("c")); await p.pick("#ccol-round-course", "B College|ART 12|BIOL M1001|ARTS 210");
  check("(L) one course opens on the other answer, and may name another C-ID too", p.$("#ccol-round-answer").value === "fold" && Array.from(p.$("#ccol-round-answer").options).map((o) => o.value).join() === "fold,keep,another", p.$("#ccol-round-answer").value);
  await p.pick("#ccol-round-answer", "another"); await p.pick("#ccol-round-to", "HIT 107"); await p.press(p.$(".ccol-round-form .ccol-next"));
  check("(L) ⭐ and only that course goes there", last(p).body.length === 1 && /B College/.test(last(p).body[0].course_id) && JSON.parse(last(p).body[0].value).to === "HIT 107" && !!p.btn("Save: keep A College ART 2 in BIOL M1001"), p.said());
  await p.press(p.key("a"));
  check("(L) a plain answer names no other C-ID", last(p).body.length === 1 && !("to" in JSON.parse(last(p).body[0].value)));
  check("(L) a fold file from before this list offers the two answers it had", LK.items(Object.assign({}, FOLDS, { groups: undefined }), null).filter((x) => x.key === "BIOL M1001")[0].answers.map((a) => a[0]).join() === "fold,keep");
  p = await FL(); p.live.push({ course_id: "_CID_FOLD_LOOK::A College|ART 2|BIOL M1001|ARTS 210", field: "cid_pattern_fold_look", value: JSON.stringify({ ruling: "fold" }), reviewed_at: "2026-12-25T18:00:00Z" }); await p.press(p.key("a"));
  check("(L) ⭐ a course somebody ruled on meanwhile keeps that answer", last(p).body.length === 1 && /B College/.test(last(p).body[0].course_id) && /1 course already held a saved answer and stayed as saved\./.test(p.said()) && JSON.parse(p.live[0].value).ruling === "fold", p.said());
  FOLDS.flagged_for_review.push(FO("C College", "ART 2H", "Painting II - Honors", "BIOL M1001", "ARTS 210", "Honors variant", 0.9));
  p = await FL(); await p.press(p.key("c")); await p.pick("#ccol-round-course", "C College|ART 2H|BIOL M1001|ARTS 210");
  check("(L) ⭐ beside courses that may fold, an Honors course offers keep alone (COBIx on #5489)", !p.$("#ccol-round-answer"), p.said());
  await p.press(p.$(".ccol-round-form .ccol-next"));
  check("(L) ⭐ and saves keep, never the answer left from another course", /C College\|ART 2H/.test(last(p).body[0].course_id) && JSON.parse(last(p).body[0].value).ruling === "keep", JSON.stringify(last(p).body));

  /* (T) */
  p = mount(Object.assign({ job: "foldretire" }, FF())); await p.open();
  check("(T) ⭐ the surest retirement is first, with where its courses went", p.item() === "BIOL M1010 Sure" && !!p.btn("Save: retire BIOL M1010") && /D College Z 1, Old, to ARTS 210/.test(p.all()), p.all().slice(0, 300));
  await p.press(p.key("c")); await p.press(p.$(".ccol-round-form .ccol-next"));
  check("(T) ⭐ keeping one needs its reason, and the box says so", p.writes().length === 0 && p.said() === "Say why it stays." && /Reason it stays/.test(p.all()), p.said());
  p.$("#ccol-round-why").value = "A college still offers it"; p.$("#ccol-round-why").dispatchEvent(new p.w.Event("input", { bubbles: true })); await p.press(p.$(".ccol-round-form .ccol-next"));
  const kv = last(p) && JSON.parse(last(p).body[0].value);
  check("(T) ⭐ the reason saves with it, and the default retires in one row", kv && kv.ruling === "keep" && kv.words === "A college still offers it" && last(p).body[0].course_id === "_CID_FOLD_RETIRE::BIOL M1010" && last(p).body[0].field === "cid_pattern_fold_retire", JSON.stringify(kv));
  await p.press(p.key("a"));
  /* a course a person sent to another C-ID is sure: what is on file about it speaks of the first C-ID */
  const row = (o) => Object.assign({ from_mid: "ENVS M1", target: "WWTR 130 X", evidence: { pattern_title_match: 0.2, margin_over_second: 0.02 } }, o), items = (r) => J.rounds.foldretire.items({ folded: [r], emptied_mids: [{ mid: "ENVS M1", members_before: 1 }] }, null)[0];
  check("(T) ⭐ a course a person sent to another C-ID retires its number as surely as a person can say it", items(row({ proposed: "WWTR 130 X", target: "WWTR 140 X" })).conf === 100 && items(row({})).conf < 50, [items(row({ proposed: "WWTR 130 X" })).conf, items(row({})).conf]);
  check("(T) a retirement says nothing is deleted", JSON.parse(last(p).body[0].value).ruling === "retire" && /BIOL M1011 retires at the next re-mint\. Nothing is deleted\./.test(p.said()), p.said());

  /* (N) nosubj: the credentials with no common subject. */
  const QT = 'The "Gold" Card', CR = "_CREDENTIAL_REVIEW::", NW = { items: [{ title: QT, why: "no signal", issuer: "Local High School", exhibits: ["MAPX-1"] }, { title: "Welding 9", why: "no signal", issuer: "", exhibits: [] },
    { title: "Lab Safety", why: "courses split", issuer: "", exhibits: ["MAPX-2", "MAPX-3"], suggested: "CHEM" }] };
  const NF = (o) => Object.assign({ job: "nosubj", list: "exhibits", files: { "kb/exhibit_subject_out/worklist.json": NW, "kb/unified_titles.json": { a: { unified_title: QT }, b: { unified_title: "Lab Safety" }, c: { unified_title: "Welding 9" }, d: { unified_title: "Not Waiting" } } } }, o || {});
  p = mount(NF({ live: [{ course_id: CR + "Welding 9", field: "subj_override", value: "PHYS", reviewed_at: "2026-12-25T01:00:00Z", reviewer_email: "x@example.org" }] })); await p.open();
  check("(N) ⭐ the form shows at once, from the guess, which says where it came from and carries no confidence", p.item() === "Lab Safety" && p.$("#ccol-round-to").value === "Chemistry" && /A guess from the title.s words: Chemistry\. Check it first\./.test(p.all()) && !/of 100|Confidence/.test(p.all()) && !p.btn("Cancel") && !!p.key("s") && !!p.key("h"), p.all().slice(0, 400));
  check("(N) ⭐ the table recommends the same guess, with no confidence and no flag, since the page has no subject to differ from", pick(p, "Lab Safety") === "CHEM Chemistry" && pick(p, QT) === "No recommendation" && !p.$("#ccol-job-table .ccol-jobt-diff"), pick(p, "Lab Safety") + " | " + pick(p, QT));
  check("(N) ⭐ the recommended pick is the round's own first answer, whatever the job's name, so a new job needs no line in the table (COBIx on #6179)", JOBREC.length > 200 && !/\.job\b/.test(JOBREC), JOBREC.slice(0, 200));
  check("(N) ⭐ a credential that took a subject since the list was built is not shown, here or in the list beside it", /2 credentials wait/.test(p.all()) && p.rows() === 2, p.rows() + " " + p.all().slice(0, 90));
  await p.press(p.key("a"));
  let two = last(p) && last(p).body;
  check("(N) ⭐ a save is the subject's code and its source, on the credential, and only adds", two && two.length === 2 && two.every((r) => r.course_id === CR + "Lab Safety") && two[0].field === "subj_override" && two[0].value === "CHEM" && two[1].field === "subj_source" && two[1].value === "a reviewer's pick"
    && /Saved: Lab Safety is under CHEM Chemistry\./.test(p.said()) && p.rows() === 1, JSON.stringify(two) + p.said());
  await p.press(p.key("u"));
  check("(N) ⭐ Undo takes both rows back and the credential returns", !p.live.some((r) => r.course_id === CR + "Lab Safety") && p.item() === "Lab Safety" && p.rows() === 2, JSON.stringify(p.live));
  await p.press(p.key("s"));
  const sentN = p.writes().length; await p.press(p.key("a"));
  check("(N) ⭐ with no guess the box is empty, and a save asks for a subject", p.item() === QT && p.$("#ccol-round-to").value === "" && p.writes().length === sentN && p.said() === "Choose a common subject." && p.d.activeElement.id === "ccol-round-to" && !p.$("#ccol-round-answer") && /Issuer: Local High School\. No course that gives credit/.test(p.all()), p.said());
  await p.pick("#ccol-round-to", "Physics"); p.$("#ccol-round-why").value = "It is a physics lab card"; p.$("#ccol-round-why").dispatchEvent(new p.w.Event("input", { bubbles: true })); await p.press(p.key("a"));
  two = last(p).body;
  check("(N) ⭐ the reason goes with the source, and a title with quotes saves and comes back", two[0].course_id === CR + QT && two[0].value === "PHYS" && two[1].value === "a reviewer's pick: It is a physics lab card", JSON.stringify(two));
  await p.press(p.key("u"));
  check("(N) and Undo reaches it too", !p.live.some((r) => r.course_id === CR + QT), JSON.stringify(p.live.map((r) => r.course_id)));
  p = mount(NF()); await p.open(); p.live.push({ course_id: CR + "Lab Safety", field: "subj_override", value: "", reviewed_at: "2026-12-25T18:00:00Z", reviewer_email: "x@example.org" });
  const blankAt = p.writes().length; await p.press(p.key("a"));
  check("(N) a blank subject on file is a saved row: nothing is sent, never half an answer beside it (COBIx on #5490)", p.writes().length === blankAt && /^Not saved: a blank subject is on file for it/.test(p.said()), p.writes().length - blankAt + " " + p.said());
  p = mount(NF()); await p.open(); p.live.push({ course_id: CR + "Lab Safety", field: "subj_override", value: "PHYS", reviewed_at: "2026-12-25T18:00:00Z", reviewer_email: "x@example.org" }); await p.press(p.key("a"));
  check("(N) ⭐ a subject someone saved meanwhile stands", p.writes().length === 0 && p.said() === "Not saved: it already has the subject PHYS. That subject stands." && p.live[0].value === "PHYS", p.said());
  p = mount(NF({ signedOut: true })); await p.open(); p.key("a").click(); await settle();
  check("(N) signed out, Save and Hold wait for a sign-in and nothing is sent", p.key("a").disabled && p.key("h").disabled && !p.key("s").disabled && p.writes().length === 0);

  results.forEach(([n, ok, why]) => { if (!ok) console.log("FAIL " + n + (why == null ? "" : "\n     " + why)); else pass++; });
  console.log(pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
