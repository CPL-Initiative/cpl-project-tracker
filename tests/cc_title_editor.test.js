/* The one exhibit title editor in College Collections (CC step 12, part 1): #commons/lists/exhibits/job/title/<title>.
   Any title in the reference can be looked up by its words, or by a MAP title under it. Its name, its issuing agencies and where it is
   taught save the rows the old reference tab saved. A name that is already a title joins the two, inside one CPL type group only.
   (A) finding a title  (B) the answers and their words  (C) what each answer saves  (D) the join and its guard  (E) a save that landed
   meanwhile  (F) the page. */
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
process.chdir(path.join(__dirname, ".."));
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_save.js", "commons_canonical_lists.js"].map((f) => fs.readFileSync(f, "utf8"));
let ok = 0, n = 0;
function check(name, pass, more) { n++; if (pass) ok++; console.log((pass ? "ok   " : "FAIL ") + name + (pass || !more ? "" : "\n     " + more)); }
const row = (ut, issuer, types, more) => Object.assign({ ut, issuer, trainer: null, cpl_types: types || [], raw_variants: [{ r: ut, c: 1 }] }, more || {});
const ROWS = [row("Engine Repair (ASE A1)", "ASE", ["Industry Certification"], { raw_variants: [{ r: "ASE A1 - Engine Repair", c: 1 }, { r: "Auto Engines A1", c: 1 }] }), row("Engine Repair Specialist (ASE A1)", "ASE", ["Industry Certification"]),
  row("Food Handler", null), row("Welding 1", "California Community Colleges", ["Credit By Exam"], { issuers: ["California Community Colleges", "American Welding Society"], trainer: "Local 20" }), row("Welding Certificate", "American Welding Society", ["Industry Certification"]), row("Old Engine Title", "ASE", ["Industry Certification"]), row("Mixed One", "ASE", ["Credit By Exam", "Industry Certification"]), row("Mixed Two", "ASE", ["Portfolio Review", "Military"])];
const TYPES = { "Engine Repair (ASE A1)": { group: "cert" }, "Engine Repair Specialist (ASE A1)": { group: "cert" }, "Old Engine Title": { group: "cert" }, "Welding 1": { group: "graded" }, "Welding Certificate": { group: "cert" }, "Food Handler": { group: "" }, "Mixed One": { group: "mixed" }, "Mixed Two": { group: "mixed" } };
const ID = (t) => "_CREDENTIAL_REVIEW::" + t;
const txt = (e) => (e ? e.textContent : "").replace(/\s+/g, " ").trim(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* The database's own reading of an ilike pattern: a backslash takes the next mark as it is, % and * are any text, _ is any one letter. */
const like = (p) => new RegExp("^" + p.replace(/\\(.)|([*%])|(_)|([.+?^${}()|[\]])/g, (m, own, any, one, mark) => (own ? "\\" + own : any ? ".*" : one ? "." : "\\" + mark)) + "$", "i");

function mount(opts) {
  const o = opts || {}, dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/exhibits", runScripts: "dangerously" }), w = dom.window, store = { cpl_team_pass: "phrase" };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const s = { email: "reviewer@example.org", access_token: "t" }, live = (o.live || []).map((r) => Object.assign({ reviewed_at: "2026-12-01T00:00:00Z", reviewer_email: "other@example.org" }, r)), sent = [];
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k", Authorization: "Bearer k" }, x || {}) };
  w.CPL_TABS = { loads: [], loadScript: (src, name, done) => { w.CPL_TABS.loads.push(src); if (src === "credential_reference_data.js" && !o.lost) w.CPL_CREDENTIAL_REFERENCE = { unified_titles: ROWS }; setTimeout(done, 5); } };
  const answer = (good, body) => Promise.resolve({ ok: good, status: good ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body) });
  w.fetch = (url, init) => {
    const u = decodeURIComponent(String(url)), f = u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0], how = (init && init.method) || "GET";
    if (/\/kb_curation/.test(u)) {
      const taken = u.match(/field=eq\.([^&]*)&value=(i?like|eq)\.(.*)$/);
      if (how === "GET" && taken) return answer(true, live.filter((r) => r.field === taken[1] && (taken[2] === "eq" ? r.value === taken[3] : like(taken[3]).test(r.value))).map((r) => ({ course_id: r.course_id, value: r.value })));
      if (how === "GET") { const ids = (u.match(/course_id=in\.\((.*?)\)(?:&order|$)/) || [])[1], fields = (u.match(/field=in\.\(([^)]*)\)/) || [])[1]; return answer(true, live.filter((r) => (!ids || ids.includes('"' + r.course_id + '"')) && (!fields || fields.split(",").includes(r.field)) && (ids || fields))); }
      const rows = init.body ? [].concat(JSON.parse(init.body)) : [];
      sent.push({ how, u, rows });
      if (how === "POST") rows.forEach((r) => { const i = live.findIndex((x) => x.course_id === r.course_id && x.field === r.field); if (i < 0) live.push(r); else live[i] = r; });
      if (how === "PATCH") { const r = live.find((x) => u.includes('"' + x.course_id + '"') && u.includes("field=eq." + x.field) && u.includes("reviewed_at=eq." + x.reviewed_at)); if (r) Object.assign(r, rows[0]); return answer(true, r ? [r] : []); }
      return answer(true, rows);
    }
    if (/supabase\.co/.test(u)) return answer(true, []);
    if (f === "kb/exhibit_left_map.json") return answer(!o.noTypes, { canonicals: TYPES });
    return fs.existsSync(f) ? answer(true, fs.readFileSync(f, "utf8")) : answer(false, "");
  };
  SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
  const $ = (q) => w.document.querySelector(q);
  const until = async (fn) => { for (let i = 0; i < 300 && !fn(); i++) await sleep(20); return fn(); };
  return { w, $, live, sent, until, J: w.CPL_COMMONS_JOBS, go: async (to) => { w.location.hash = "#commons/lists/" + to; await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), to); }, round: () => txt($("#ccol-round")) };
}
const plain = (rows) => rows.map((r) => [r.course_id.replace(/::.*/, "::"), r.field, typeof r.value === "string" ? r.value : r.value.ruling + ":" + (r.value.to || "")].join(" | "));

(async function () {
  const a = mount(), J = a.J, K = J.rounds.title, find = J.JOBS.title.pick().find, item = async (t) => (await find(t)).items[0], acts = (x) => x.answers.map((r) => r[0]).join();
  const save = async (x, ans) => K.check(x, ans), pairs = (g) => (g.rows || []).map((r) => r.course_id.replace(ID(""), "") + " | " + r.field + " | " + r.value + (r.was != null ? " | was " + r.was : ""));
  check("(A) an exact title finds itself alone", (await find("Engine Repair (ASE A1)")).n === 1);
  check("(A) ⭐ a MAP title under it finds it, after the titles whose own name fits", (await find("auto engines")).items.map((x) => x.key).join() === "Engine Repair (ASE A1)" && (await find("engine")).items[0].key === "Old Engine Title", (await find("engine")).items.map((x) => x.key).join());
  const food = await item("Food Handler"), eng = await item("Engine Repair (ASE A1)"), weld = await item("Welding 1");
  check("(B) a title takes four answers, and one with no agency starts there", acts(eng) === "name,agency,none,school" && food.start.ruling === "agency" && eng.start.ruling === "name", acts(eng) + " " + food.start.ruling);
  check("(B) ⭐ an agency the reference lists too is said, and no save takes it away", /also lists American Welding Society\. A save here adds an agency and takes none/.test(K.facts(weld)[1].lines.join(" ")), K.facts(weld)[1].lines.join(" "));
  check("(B) ⭐ the button says a join in words, with what the other title holds", K.said(eng, { ruling: "name", name: "Old Engine Title" }) === "join it to Old Engine Title, which holds 1 MAP title", K.said(eng, { ruling: "name", name: "Old Engine Title" }));
  check("(B) ⭐ a name typed in other capitals is the same title", K.said(eng, { ruling: "name", name: "old engine title" }) === "join it to Old Engine Title, which holds 1 MAP title" && !/^join/.test(K.said(eng, { ruling: "name", name: "engine repair (ase a1)" })));
  check("(B) ⭐ a join shows the other title before the save, and a plain name shows nothing", K.reach(eng, { ruling: "name", name: "Welding 1" }).join(" ") === "Welding 1 is a title already. Saving joins this one to it. Issued by California Community Colleges and American Welding Society. It holds 1 MAP title: Welding 1." && !K.reach(eng, { ruling: "name", name: "Engine Repair Technician" }).length && !K.reach(eng, { ruling: "agency", lines: ["ASE"] }).length, K.reach(eng, { ruling: "name", name: "Welding 1" }).join(" "));
  check("(B) an empty or unchanged answer saves nothing", K.lacks(eng, { ruling: "agency", lines: [] }) && K.lacks(eng, { ruling: "agency", lines: ["ASE"] }) && K.lacks(eng, { ruling: "name", name: eng.key }) && !K.lacks(food, { ruling: "agency", lines: ["ServSafe"] }));
  check("(C) a new name is one row", pairs(await save(eng, { ruling: "name", name: "Engine Repair Technician (ASE A1)" })).join() === "Engine Repair (ASE A1) | unified_title_override | Engine Repair Technician (ASE A1)");
  check("(C) ⭐ two agencies are the main one and one row for the rest", pairs(await save(food, { ruling: "agency", lines: ["ServSafe", "ANAB", "NRFSP"] })).join(" ; ") === "Food Handler | issuing_agency_override | ServSafe ; Food Handler | issuing_agency_additional_override | ANAB | NRFSP", pairs(await save(food, { ruling: "agency", lines: ["ServSafe", "ANAB", "NRFSP"] })).join(" ; "));
  check("(C) no formal agency is a blank row, as the old tab wrote it", JSON.stringify((await save(food, { ruling: "none" })).rows.map((r) => [r.field, r.value])) === '[["issuing_agency_override",""]]');
  const two = mount({ live: [{ course_id: ID("Food Handler"), field: "issuing_agency_override", value: "ServSafe" }, { course_id: ID("Food Handler"), field: "issuing_agency_additional_override", value: "ANAB | NRFSP" }] });
  const both = async () => (await two.J.JOBS.title.pick().find("Food Handler")).items[0], twoSave = async (ans) => pairs(await two.J.rounds.title.check(await both(), ans)).join(" ; ");
  check("(C) ⭐ no formal agency clears the other agencies too, and Undo can put them back", await twoSave({ ruling: "none", lines: ["ServSafe"] }) === "Food Handler | issuing_agency_override |  | was ServSafe ; Food Handler | issuing_agency_additional_override |  | was ANAB | NRFSP", await twoSave({ ruling: "none" }));
  check("(C) ⭐ one agency in place of three clears the rest", await twoSave({ ruling: "agency", lines: ["ServSafe"] }) === "Food Handler | issuing_agency_override | ServSafe | was ServSafe ; Food Handler | issuing_agency_additional_override |  | was ANAB | NRFSP", await twoSave({ ruling: "agency", lines: ["ServSafe"] }));
  two.live[0].value = two.live[1].value = "";
  check("(C) ⭐ …and the title then opens with no agency at all", (await both()).lines.agency.length === 0 && /no formal agency issues it/.test(two.J.rounds.title.line(await both())), JSON.stringify((await both()).lines));
  check("(C) ⭐ sites save the list and the joined name", pairs(await save(weld, { ruling: "school", lines: ["Local 20", "Local 44"] })).join(" ; ") === 'Welding 1 | training_sites_override | [{"site":"Local 20","college":""},{"site":"Local 44","college":""}] ; Welding 1 | training_agency_override | Local 20; Local 44', pairs(await save(weld, { ruling: "school", lines: ["Local 20", "Local 44"] })).join(" ; "));
  a.live.push({ course_id: ID("Mixed One"), field: "training_sites_override", value: '[{"site":"Local 20","college":"Cerritos College"}]', reviewed_at: "2026-12-26T00:00:00Z" });
  check("(C) ⭐ a college saved with a site stays with it", /^Mixed One \| training_sites_override \| \[\{"site":"Local 20","college":"Cerritos College"\},\{"site":"Local 44","college":""\}\]/.test(pairs(await save(await item("Mixed One"), { ruling: "school", lines: ["Local 20", "Local 44"] }))[0]), pairs(await save(await item("Mixed One"), { ruling: "school", lines: ["Local 20", "Local 44"] }))[0]);
  check("(D) ⭐ a join files the name and the confirm", pairs(await save(eng, { ruling: "name", name: "Old Engine Title" })).join(" ; ") === "Engine Repair (ASE A1) | unified_title_override | Old Engine Title ; Engine Repair (ASE A1) | unified_title_merge_confirm | Old Engine Title");
  check("(D) ⭐ a graded title and a cert-based one stay apart", /keeps graded and cert-based titles apart/.test((await save(weld, { ruling: "name", name: "Welding Certificate" })).stop || ""));
  check("(D) ⭐ two titles that each mix both kinds stay apart, as on the old tab", /a mix of graded and cert-based types/.test((await save(await item("Mixed One"), { ruling: "name", name: "Mixed Two" })).stop || ""));
  check("(D) ⭐ a title with no CPL type on file waits", /has no CPL type on file yet/.test((await save(food, { ruling: "name", name: "Welding Certificate" })).stop || ""));
  a.live.push({ course_id: ID("Old Engine Title"), field: "unified_title_override", value: "Engine Repair Specialist (ASE A1)", reviewed_at: "2026-12-26T00:00:00Z" });
  check("(D) ⭐ a join lands where the other title is saved to go", pairs(await save(eng, { ruling: "name", name: "Old Engine Title" })).every((p) => / \| Engine Repair Specialist \(ASE A1\)$/.test(p)));
  const chained = { ruling: "name", name: "Old Engine Title" }, went = K.after(eng, chained, {}, "", await save(eng, chained));
  check("(D) ⭐ the words after a join name the title it lands on, and the one that was typed", /^Saved: Engine Repair \(ASE A1\) joins Engine Repair Specialist \(ASE A1\), which Old Engine Title is saved to become\. The daily/.test(went), went);
  a.live[a.live.length - 1].value = "Engine Repair (ASE A1)";
  check("(D) ⭐ two titles never join each other in a circle", /already saved to become Engine Repair \(ASE A1\)/.test((await save(eng, { ruling: "name", name: "Old Engine Title" })).stop || ""));
  a.live.push({ course_id: ID("Welding 1"), field: "unified_title_override", value: "Welding Basics", reviewed_at: "2026-12-26T00:00:00Z" });
  check("(D) ⭐ a name saved for another title already is not given twice, and the words say how to join them", /Welding 1 is already saved to take that name\. To join the two, type Welding 1\./.test((await save(await item("Welding Certificate"), { ruling: "name", name: "Welding Basics" })).stop || ""));
  check("(D) ⭐ …in any capitals, as a title is", /Welding 1 is already saved to take that name/.test((await save(await item("Welding Certificate"), { ruling: "name", name: "WELDING basics" })).stop || ""));
  check("(D) ⭐ a mark that a search reads as any text stops nothing", !(await save(await item("Welding Certificate"), { ruling: "name", name: "Welding *" })).stop && !(await save(await item("Welding Certificate"), { ruling: "name", name: "Welding _asics" })).stop);
  a.live.push({ course_id: ID("Mixed One"), field: "unified_title_override", value: "Weld\\Cut 100%", reviewed_at: "2026-12-26T00:00:00Z" });
  check("(D) a taken name with such a mark in it is still found", /Mixed One is already saved to take that name/.test((await save(await item("Welding Certificate"), { ruling: "name", name: "weld\\cut 100%" })).stop || ""));
  check("(D) the title that holds that name may still save it again", !(await save(await item("Welding 1"), { ruling: "name", name: "Welding Basics" })).stop);
  a.live.push({ course_id: ID("Food Handler"), field: "issuing_agency_override", value: "ServSafe", reviewed_at: "2026-12-26T00:00:00Z" });
  check("(E) ⭐ a save that landed meanwhile stands", /someone saved an issuing agency/.test((await save(food, { ruling: "agency", lines: ["ANAB"] })).stop || ""));
  check("(E) ⭐ another field's save does not stop this one", !(await save(food, { ruling: "name", name: "Food Handler Card" })).stop);
  const again = await item("Food Handler");
  check("(E) a replaced value rides along for Undo", pairs(await save(again, { ruling: "agency", lines: ["ANAB"] })).join() === "Food Handler | issuing_agency_override | ANAB | was ServSafe", again.now);
  const blind = mount({ noTypes: true }), e2 = (await blind.J.JOBS.title.pick().find("Engine Repair (ASE A1)")).items[0];
  check("(D) ⭐ with the types unread a join does not save", await blind.J.rounds.title.check(e2, { ruling: "name", name: "Old Engine Title" }).then((g) => !!g.stop, () => true));

  /* (F) the page */
  const g = mount(); await g.go("exhibits/job/title");
  check("(F) ⭐ with no title chosen it asks for one, and loads nothing", await g.until(() => /Type words from an exhibit title/.test(g.round())) && !g.w.CPL_TABS.loads.length, g.round().slice(0, 200));
  const b = mount(); await b.go("exhibits/job/title/Food Handler");
  check("(F) ⭐ its address opens the one title", await b.until(() => /Food Handler/.test(b.round()) && b.$("#ccol-round-line-0")), b.round().slice(0, 300));
  const type = (id, v) => { const e = b.$(id); e.value = v; e.dispatchEvent(new b.w.Event("input", { bubbles: true })); };
  type("#ccol-round-line-0", " ServSafe "); type("#ccol-round-line-1", "ANAB"); type("#ccol-round-line-2", "ServSafe");
  check("(F) ⭐ a box more appears as the last one is used, and the known agencies are offered", !!b.$("#ccol-round-line-3") && !b.$("#ccol-round-line-4") && b.$("#ccol-round-known").querySelectorAll("option").length === 3, b.$("#ccol-round-known").querySelectorAll("option").length);
  const button = () => txt(Array.from(b.w.document.querySelectorAll("#ccol-round button")).filter((x) => /^Save/.test(txt(x)))[0]);
  check("(F) ⭐ the Save button says what is typed, as it is typed, and a name typed twice once", button() === "Save: issue it by ServSafe and ANAB", button());
  const press = (re) => { const e = Array.from(b.w.document.querySelectorAll("#ccol-round button")).filter((x) => re.test(txt(x)))[0]; if (e) e.click(); return !!e; };
  check("(F) the Save button is there", press(/^Save/));
  check("(F) ⭐ Save sends the two agencies", await b.until(() => b.sent.length) && plain(b.sent[0].rows).join(" ; ") === "_CREDENTIAL_REVIEW:: | issuing_agency_override | ServSafe ; _CREDENTIAL_REVIEW:: | issuing_agency_additional_override | ANAB", JSON.stringify(b.sent.map((x) => plain(x.rows))));
  check("(F) it says what was saved", await b.until(() => /Food Handler is issued by ServSafe and ANAB\./.test(b.round())), b.round().slice(0, 300));
  check("(F) ⭐ Undo takes both rows back", press(/^Undo/) && await b.until(() => b.sent.length > 1 && b.sent.slice(1).every((x) => x.how === "DELETE")), JSON.stringify(b.sent.slice(1).map((x) => [x.how, x.u.slice(-160)])));
  const c = mount({ lost: true }); await c.go("exhibits/job/title/Food Handler");
  check("(F) ⭐ when the file does not arrive it says so", await c.until(() => /The exhibit titles could not be read/.test(c.round())), c.round().slice(0, 200));
  const d = mount(); await d.go("exhibits/job/title/Engine Repair (ASE A1)"); await d.until(() => d.$("#ccol-round-name"));
  const nm = d.$("#ccol-round-name"); nm.value = "Old Engine Title"; nm.dispatchEvent(new d.w.Event("input", { bubbles: true }));
  check("(F) ⭐ a name that is a title already shows that title, and the button says join, before any press", /Old Engine Title is a title already\. Saving joins this one to it\./.test(txt(d.$(".ccol-round-reach"))) && Array.from(d.w.document.querySelectorAll("#ccol-round button")).some((x) => /^Save: join it to Old Engine Title/.test(txt(x))) && !d.sent.length, txt(d.$(".ccol-round-reach")));
  d.live.push({ course_id: ID("Welding 1"), field: "unified_title_override", value: "Engine Basics", reviewed_at: "2026-12-26T00:00:00Z" });
  const name2 = d.$("#ccol-round-name"); name2.value = "Engine Basics"; name2.dispatchEvent(new d.w.Event("input", { bubbles: true }));
  Array.from(d.w.document.querySelectorAll("#ccol-round button")).filter((x) => /^Save/.test(txt(x)))[0].click();
  check("(F) ⭐ a stop that another name gets past keeps the title and what was typed", await d.until(() => /To join the two, type Welding 1\./.test(d.round())) && /Engine Repair \(ASE A1\)/.test(d.round()) && (d.$("#ccol-round-name") || {}).value === "Engine Basics" && !d.sent.length, d.round().slice(0, 300) + " | " + (d.$("#ccol-round-name") || {}).value);
  check("(F) the known titles are offered as the name is typed", d.$("#ccol-round-known").querySelectorAll("option").length === ROWS.length);
  const e = mount(); await e.go("exhibits"); await e.until(() => e.$("#ccol-title-round"));
  check("(F) ⭐ a title's row leads to it", /^#commons\/lists\/exhibits\/job\/title\/.+/.test((e.$("#ccol-title-round") || { getAttribute: () => "" }).getAttribute("href")) && !e.w.CPL_TABS.loads.includes("credential_reference_data.js"));
  console.log(ok + "/" + n + " checks passed"); process.exit(ok === n ? 0 : 1);
})().catch((x) => { console.error(x); process.exit(1); });
