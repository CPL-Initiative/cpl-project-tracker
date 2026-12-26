/* The one course editor in College Collections (CC step 15, part 1): #commons/lists/courses/job/course/<number>.
   Any common course can be looked up by its number or by words in its title. Its common subject is kept, moved or listed under a second one,
   and its name corrected, with the rows the old Courses list and the doubt round write.
   (A) finding a course  (B) the answers each course may take  (C) what each answer saves  (D) a save that landed meanwhile stands
   (E) the page: an arrival by address, one save, its Undo, and a file that does not arrive. */
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
process.chdir(path.join(__dirname, ".."));
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_save.js", "commons_canonical_lists.js"].map((f) => fs.readFileSync(f, "utf8"));
let ok = 0, n = 0;
function check(name, pass, more) { n++; if (pass) ok++; console.log((pass ? "ok   " : "FAIL ") + name + (pass || !more ? "" : "\n     " + more)); }
const course = (id, title, disc, more) => Object.assign({ kind: "Course", id, title, disc, xdisc: null, members: 3, subj: ["AAA"], id_system: "M-ID", locked: false, flags: {}, reviewed_by: null, dsrc: null, dconf: null }, more || {});
const ROWS = [course("POLS M1007", "African American/Black Politics", "Political Science", { dsrc: "top_code", dconf: 0.5 }), course("WELD M1003", "Welding & Cutting", "Welding"), course("WELD M1004", "Welding and Cutting for Artists", "Welding", { xdisc: ["Art"] }),
  course("WELD M1005", "Welding Symbols", "Welding"), course("ATC M1001", "Aerodynamics", null), course("ACCT 110", "Financial Accounting", "Accounting", { id_system: "C-ID" })].concat(Array.from({ length: 40 }, (x, i) => course("ENGL M" + (2000 + i), "Reading Topic " + i, "English")));
const txt = (e) => (e ? e.textContent : "").replace(/\s+/g, " ").trim(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function mount(opts) {
  const o = opts || {}, dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/courses", runScripts: "dangerously" }), w = dom.window, store = { cpl_team_pass: "phrase" };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const s = { email: "reviewer@example.org", access_token: "t" }, live = (o.live || []).map((r) => Object.assign({ reviewed_at: "2026-12-01T00:00:00Z", reviewer_email: "other@example.org" }, r)), sent = [];
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k", Authorization: "Bearer k" }, x || {}) };
  w.CPL_TABS = { loads: [], loadScript: (src, name, done) => { w.CPL_TABS.loads.push(src); if (src === "unified_courses_data.js" && !o.lost) w.CPL_UNIFIED_COURSES = { rows: ROWS }; setTimeout(done, 5); } };
  const answer = (good, body) => Promise.resolve({ ok: good, status: good ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body) });
  w.fetch = (url, init) => {
    const u = decodeURIComponent(String(url)), f = u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0], how = (init && init.method) || "GET";
    if (/\/kb_curation/.test(u)) {
      if (how === "GET") { const ids = (u.match(/course_id=in\.\(([^)]*)\)/) || [])[1], fields = (u.match(/field=in\.\(([^)]*)\)/) || [])[1]; return answer(true, live.filter((r) => (!ids || ids.includes('"' + r.course_id + '"')) && (!fields || fields.split(",").includes(r.field)) && (ids || fields))); }
      const rows = init.body ? [].concat(JSON.parse(init.body)) : [];
      sent.push({ how, u, rows });
      if (how === "POST") rows.forEach((r) => { const i = live.findIndex((x) => x.course_id === r.course_id && x.field === r.field); if (i < 0) live.push(r); else live[i] = r; });
      if (how === "PATCH") { const r = live.find((x) => u.includes('"' + x.course_id + '"') && u.includes("field=eq." + x.field) && u.includes("reviewed_at=eq." + x.reviewed_at)); if (r) Object.assign(r, rows[0]); return answer(true, r ? [r] : []); }
      return answer(true, rows);
    }
    if (/supabase\.co/.test(u)) return answer(true, []);
    if (f === "unified_courses_index.js") return answer(true, "window.CPL_UC_INDEX = " + JSON.stringify(ROWS.map((r) => [r.id, r.title, "AAA", "Course", 3])) + ";");
    return fs.existsSync(f) ? answer(true, fs.readFileSync(f, "utf8")) : answer(false, "");
  };
  SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
  const $ = (q) => w.document.querySelector(q);
  const until = async (fn) => { for (let i = 0; i < 300 && !fn(); i++) await sleep(20); return fn(); };
  return { w, $, live, sent, until, J: w.CPL_COMMONS_JOBS, go: async (to) => { w.location.hash = "#commons/lists/" + to; await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), to); }, round: () => txt($("#ccol-round")) };
}
const plain = (rows) => rows.map((r) => [r.course_id.replace(/::.*/, "::"), r.field, typeof r.value === "string" ? r.value : r.value.ruling + ":" + (r.value.to || "")].join(" | "));

(async function () {
  const a = mount(), J = a.J, C = J.courses, K = J.rounds.course, find = J.JOBS.course.pick().find;
  /* (A) */
  check("(A) a number finds its one course, however it is typed", C.match(ROWS, " weld  m1003 ").map((r) => r.id).join() === "WELD M1003");
  check("(A) ⭐ words find every title that holds them all, the shortest first, and & reads as and", ["welding and cut", "Cutting, welding", "weld & cutting"].every((t) => C.match(ROWS, t).map((r) => r.id).join() === "WELD M1003,WELD M1004"));
  check("(A) words no title holds, and no words, find nothing", !C.match(ROWS, "zymurgy").length && !C.match(ROWS, "  ").length);
  const many = await find("reading topic");
  check("(A) ⭐ a wide search shows 30 and says how many there are", many.items.length === 30 && many.n === 40);
  /* (B) */
  const item = async (id) => (await find(id)).items[0], acts = (x) => x.answers.map((y) => y[0]).join(), weld = await item("WELD M1003"), aero = await item("ATC M1001"), acct = await item("ACCT 110");
  check("(B) a course takes four answers", acts(weld) === "keep,move,crosslist,name", acts(weld));
  check("(B) ⭐ a course with no common subject has none to keep", acts(aero) === "move,name" && aero.start.ruling === "move" && /no common subject/.test(K.line(aero, String)), acts(aero));
  check("(B) ⭐ an official course keeps its own title", acts(acct) === "keep,move,crosslist" && /keeps its own title/.test(txt({ textContent: K.facts(acct)[0].lines.join(" ") })), acts(acct));
  const pols = K.facts(await item("POLS M1007"))[0].lines.join(" ");
  check("(B) it says where the common subject came from, and how sure", /came from its TOP code.*50 of 100 sure/.test(pols), pols);
  check("(B) an empty answer is not saved", K.lacks(weld, { ruling: "move", to: [] }) && K.lacks(weld, { ruling: "name", name: "" }) && K.lacks(weld, { ruling: "name", name: weld.name }) && !K.lacks(weld, { ruling: "keep", to: [] }));
  const said = (x, ans) => K.said(x, ans, String), lines = (x) => K.facts(x)[0].lines.join(" ");
  check("(B) ⭐ it says where the other courses under the same local codes sit", /Of the 44 other common courses under that code, 40 sit in English, 3 in Welding, 1 in Accounting\./.test(lines(await item("POLS M1007"))), lines(await item("POLS M1007")));
  const bare = [["ATC M1001", "Aviation Basics"], ["ATC M1002", "Tower Work"]].map((x) => ({ id: x[0], title: x[1], disc: "", id_system: "M-ID" }));
  check("(B) ⭐ two courses with no common subject are not named as sharing one", !C.named(bare, bare[1], "", "Aviation Basics").length && C.named(bare.map((r) => Object.assign({}, r, { disc: "Aeronautics" })), bare[1], "Aeronautics", "aviation basics").join() === "ATC M1001");
  check("(B) ⭐ a name another course of its subject carries is said before the save, and does not stop it", said(weld, { ruling: "name", name: "welding  symbols" }) === "name it welding  symbols (WELD M1005 already carries that name)" && !K.lacks(weld, { ruling: "name", name: "Welding Symbols" }), said(weld, { ruling: "name", name: "welding  symbols" }));
  check("(B) ⭐ a course code, a unit count or capitals in a name are said too", ["WELD 101 Welding One", "Welding One 3 units", "WELDING ONE"].map((t) => (/\((.*)\)$/.exec(said(weld, { ruling: "name", name: t })) || [])[1]).join("; ") === "it carries a course code; it carries a unit count; it carries capitals throughout");
  check("(B) ⭐ it points to the list of its local courses and states no count of its own (WELD M1005 said 2 and lists 3)", !/\d+ local course/.test(lines(weld)) && /shows its local courses under Local courses\./.test(lines(weld)), lines(weld).slice(0, 200));
  check("(B) a name of its own is not questioned", said(weld, { ruling: "name", name: "Welding One" }) === "name it Welding One" && !/already/.test(lines(weld)));
  /* (C) */
  const save = async (x, ans) => { const got = await K.check(x, ans, null, ["Art", "Welding", "Sign Language, American"], String); return got.stop || plain(got.rows).join("; "); };
  check("(C) ⭐ keep writes the ruling and its common subject", await save(weld, { ruling: "keep", to: [] }) === "_CCR_PROCEDURE_REQUEST:: | ccr_procedure_request | keep:; WELD M1003 | discipline | Welding", await save(weld, { ruling: "keep", to: [] }));
  check("(C) ⭐ move writes the new common subject", /move:Art; WELD M1003 \| discipline \| Art$/.test(await save(weld, { ruling: "move", to: ["Art"] })));
  check("(C) ⭐ a name writes one row and touches no subject", await save(weld, { ruling: "name", name: "Welding and Cutting" }) === "WELD M1003 | unified_title | Welding and Cutting");
  const two = await save(await item("WELD M1004"), { ruling: "crosslist", to: ["Sign Language, American"] });
  check("(C) ⭐ a second subject keeps the ones it has already", /cross_listed_disciplines \| Art, Sign Language, American; WELD M1004 \| discipline \| Welding$/.test(two), two);
  /* (D) */
  a.live.push({ course_id: "WELD M1003", field: "discipline", value: "Art", reviewed_at: "2026-12-26T00:00:00Z" });
  check("(D) ⭐ a common subject someone saved after the page showed it stands", /^Not saved: someone saved a common subject for WELD M1003/.test(await save(weld, { ruling: "keep", to: [] })) && /^Not saved/.test(await save(weld, { ruling: "name", name: "X y" })));
  const again = await item("WELD M1003"), got = await K.check(again, { ruling: "move", to: ["Welding"] }, null, [], String);
  check("(D) ⭐ found again it shows that answer, and a new save keeps it for Undo", again.now === "Art" && got.rows.filter((r) => r.field === "discipline")[0].was === "Art" && /Saved here since the list was built/.test(K.facts(again)[0].lines.join(" ")));
  /* (E) */
  const b = mount({ live: [{ course_id: "WELD M1003", field: "unified_title", value: "Welding 1" }] });
  await b.go("courses/job/course/WELD M1003");
  check("(E) ⭐ its address opens the one course", await b.until(() => /WELD M1003 Welding 1/.test(b.round())), b.round().slice(0, 300));
  check("(E) it names no other job and no list to go back to", !b.$("#ccol-find-back") && !/in this job has a ruling/.test(b.round()));
  const sel = b.$("#ccol-round-answer"); sel.value = "name"; sel.dispatchEvent(new b.w.Event("change"));
  const box = b.$("#ccol-round-name"); check("(E) the name box holds its name now", box && box.value === "Welding 1" && /Its name/.test(txt(box.parentNode)));
  box.value = "  Welding  and Cutting "; box.dispatchEvent(new b.w.Event("input"));
  const word = (t) => Array.from(b.w.document.querySelectorAll("#ccol-round button")).filter((x) => txt(x).indexOf(t) === 0)[0];
  word("Save").click();
  check("(E) ⭐ one press saves the name, without the spaces typed around it", await b.until(() => b.live.some((r) => r.field === "unified_title" && r.value === "Welding and Cutting")) && await b.until(() => /is named Welding and Cutting/.test(b.round())), b.round().slice(0, 260));
  word("Undo").click();
  check("(E) ⭐ Undo puts the earlier name back", await b.until(() => b.live.filter((r) => r.field === "unified_title")[0].value === "Welding 1"), JSON.stringify(b.live));
  const g = mount(); await g.go("courses/job/course");
  check("(E) ⭐ with no course chosen it asks for one, and loads nothing", await g.until(() => /Type a common course.s number/.test(g.round())) && !/has a ruling/.test(g.round()) && !g.w.CPL_TABS.loads.includes("unified_courses_data.js"), g.round().slice(0, 200));
  const c = mount({ lost: true }); await c.go("courses/job/course/WELD M1003");
  check("(E) ⭐ a file that does not arrive is said, and the box stays", await c.until(() => /could not be read/.test(c.round())) && !!c.$("#ccol-find"), c.round().slice(0, 200));
  const e = mount(); await e.go("courses"); await e.until(() => e.$("#ccol-course-round"));
  const link = e.$("#ccol-course-round");
  check("(E) ⭐ a course's row leads to it, and nothing loads the big file before that", !!link && /^#commons\/lists\/courses\/job\/course\/[A-Z]+%20M?\d+/.test(link.getAttribute("href")) && !e.w.CPL_TABS.loads.includes("unified_courses_data.js"), link && link.getAttribute("href"));
  console.log(ok + "/" + n + " checks passed"); process.exit(ok === n ? 0 : 1);
})().catch((x) => { console.error(x); process.exit(1); });
