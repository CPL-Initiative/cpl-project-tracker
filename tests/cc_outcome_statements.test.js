/* The unique lists of College Collections print each statement once, with how many courses or programs use it, and no outcome list
   has a status (Sam, 2026-12-30: "we will list the unique slo only once, even when it's repeated at other colleges ... I don't
   suppose we need the curated status ... count (w/ hover over course names) the number of courses (slos) and programs (plos)").
     (O) a statement stands once, the most used first, forty at a time, and the list's number is the number of statements;
     (C) no college stands in a unique list, and nothing on it filters by one;
     (S) no Status, Not curated or Curate on any of the four lists;
     (N) the count's first names show on hover and on keyboard focus, and Escape puts them away;
     (P) a press lists every course or program by name, as many as the count says, a hundred at a time;
     (F) Find looks in the statements' own words;
     (T) where the database has no such table yet, the lists print what they printed before it.
   Run: node tests/cc_outcome_statements.test.js (NODE_PATH at a jsdom install). */
"use strict";
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [], check = (name, ok, seen) => results.push([name, !!ok, seen]);
const txt = (n) => ((n || {}).textContent || "").replace(/\s+/g, " ").trim();

const COURSES = Array.from({ length: 230 }, (_, i) => ({ id: i + 1, college: "College " + String.fromCharCode(65 + (i % 7)), course_code: "WELD " + (i + 1), course_title: "Welding " + (i + 1), outcomes: ["Weld to the code."], source_kind: "outline" }));
const PROGRAMS = ["Baking", "Welding", "Nursing"].map((t, i) => ({ college: i < 2 ? "College A" : "College B", program_title: t, award: "A.S. Degree", control_number: "0000" + (i < 2 ? i + 1 : 1), plos: ["Work safely."],
  plo_flag: i < 2 ? "outcomes_set_by_the_department" : null }));
const courseName = (c) => [c.course_code, c.course_title, c.college], programName = (p) => [p.program_title, p.award, p.college];
const row = (kind, key, statement, users, name, id) => ({ kind, statement_key: key, statement, used_in: users.length, colleges: new Set(users.map((u) => u.college)).size, first_names: users.slice(0, 8).map(name), used_ids: users.map(id) });
/* As the table answers: the most used first. The second statement comes before the first in the alphabet. */
const SLOS = [row("slo", "k-code", "Weld to the code.", COURSES, courseName, (c) => c.id), row("slo", "k-arc", "Arc weld a joint.", COURSES.slice(0, 3), courseName, (c) => c.id)]
  .concat(Array.from({ length: 45 }, (_, i) => row("slo", "k-" + i, "Name tool " + String(i).padStart(2, "0") + ".", COURSES.slice(i, i + 1), courseName, (c) => c.id)));
const PLOS = [row("plo", "p-safe", "Work safely.", PROGRAMS, programName, (p) => [p.college, p.control_number])];

function mount(mode) {
  const w = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists", runScripts: "dangerously" }).window;
  const store = { cpl_team_pass: "phrase" }, asked = [];
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const answer = (status, body, total) => Promise.resolve({ ok: status < 400, status, headers: { get: (h) => (/content-range/i.test(h) && total != null ? "0-0/" + total : null) }, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body) });
  const list = (q) => decodeURIComponent((/=in\.\((.*?)\)(&|$)/.exec(q) || [])[1] || "").split(",").map((x) => x.replace(/"/g, ""));
  w.fetch = (url, o) => {
    const p = String(url).replace(/^https?:\/\/[^/]+/, "").replace(/^\//, ""), file = p.split("?")[0], q = p.split("?")[1] || "";
    if (!/supabase/.test(url)) return fs.existsSync(path.join(ROOT, file)) ? answer(200, read(file)) : answer(404, "");
    asked.push(decodeURIComponent(p));
    const [from, to] = ((o && o.headers && o.headers.Range) || "0-999").split("-").map(Number);
    if (/outcome_statements/.test(p)) {
      if (mode === "missing") return answer(404, { code: "PGRST205", message: "Could not find the table 'public.outcome_statements' in the schema cache" });
      let L = /kind=eq\.slo/.test(q) ? SLOS : PLOS;
      const key = (/statement_key=eq\.([^&]+)/.exec(q) || [])[1], find = (/statement=ilike\.\*(.*?)\*/.exec(decodeURIComponent(q)) || [])[1];
      if (key) L = L.filter((s) => s.statement_key === key);
      if (find) L = L.filter((s) => s.statement.toLowerCase().includes(find.toLowerCase()));
      return answer(200, L.slice(from, to + 1).map((s) => { const c = Object.assign({}, s); if (!/used_ids/.test(q)) delete c.used_ids; return c; }), L.length);
    }
    if (/course_outcomes/.test(p)) {
      if (!/id=in\./.test(q)) return answer(200, COURSES.slice(0, 2), 2);
      if (mode === "names fail") return answer(500, { message: "no" });
      const ids = list(q).map(Number); return answer(200, COURSES.filter((c) => ids.includes(c.id) && !(mode === "one gone" && c.id === 5)).reverse());
    }
    if (/program_requirement_records/.test(p)) return /control_number=in\./.test(q) ? answer(200, PROGRAMS.filter((x) => list(q).includes(x.control_number))) : answer(200, PROGRAMS, 3);
    return answer(200, []);
  };
  const s = w.document.createElement("script"); s.textContent = read("credential_key.js") + "\n" + read("commons_canonical_lists.js"); w.document.body.appendChild(s);
  const $ = (q) => w.document.querySelector(q), $$ = (q) => Array.from(w.document.querySelectorAll(q));
  const settle = async (n) => { for (let i = 0; i < (n || 12); i++) await new Promise((r) => setTimeout(r, 15)); };
  const go = async (tab) => {
    w.location.hash = "#commons/lists/" + tab; await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), tab);
    for (let i = 0; i < 40 && !$(".ccol-table tbody tr"); i++) await settle();
    await settle();
  };
  const titles = () => $$(".ccol-table tbody .ccol-item-btn").map(txt), count = (t) => $$(".ccol-table tbody tr").filter((r) => txt(r.querySelector(".ccol-item-btn")) === t)[0].querySelector("[data-count]");
  return { w, $, $$, go, settle, asked, titles, count, used: () => $$("#ccol-used li").map(txt), side: () => txt($(".ccol-side")) };
}

(async () => {
  const m = mount(), LISTS = ["course_slos", "slos", "program_plos", "plos"], seen = {};
  for (const tab of LISTS) {
    await m.go(tab);
    seen[tab] = { cols: m.$$(".ccol-table thead th").map(txt), all: txt(m.$("#commons-root .ccol-table")) + " " + m.side(), words: m.$$("#commons-root button").map(txt), selects: m.$$("#commons-root select").map((x) => x.getAttribute("aria-label")) };
  }
  check("(S) ⭐ no Status, Not curated or Curate on any of the four lists",
    LISTS.every((t) => !seen[t].cols.some((c) => /Status/.test(c)) && !/Not curated|\bStatus\b/.test(seen[t].all) && !seen[t].words.some((b) => /^(All|Curated|Not curated|Curate|Close Curate|(Hide|Show) Status)\b/.test(b))), LISTS.map((t) => [t, seen[t].cols, seen[t].words.filter((b) => /urate|^All|Status/.test(b))]));
  check("(C) ⭐ a unique list has two columns, the statement and its count", seen.slos.cols.join() === "Item,Courses" && seen.plos.cols.join() === "Item,Programs", [seen.slos.cols, seen.plos.cols]);
  check("(S) the local lists keep their subject, and the way to hide it", seen.course_slos.cols.join() === "Item,Subject" && seen.program_plos.cols.join() === "Item,Subject" && seen.course_slos.words.includes("Hide Subject"), seen.course_slos);

  await m.go("slos");
  const first = m.titles();
  check("(O) ⭐ a statement 230 courses use stands once", first.filter((t) => t === "Weld to the code.").length === 1 && new Set(first).size === first.length, first.slice(0, 5));
  check("(O) ⭐ the most used comes first, whatever the alphabet says", first[0] === "Weld to the code." && first[1] === "Arc weld a joint.", first.slice(0, 3));
  check("(O) the list's number is the number of statements", txt(m.$('[data-part="slos"]')) === "Unique SLOs (47)" && /Showing 40 of 40 loaded, 47 in all\./.test(txt(m.$("#commons-root"))) && !/can repeat|read from \d/.test(txt(m.$("#commons-root"))), txt(m.$(".ccol-note")));
  m.$(".ccol-more button").click(); await m.settle(20);
  const more = m.titles();
  check("(O) ⭐ the next forty follow, none of them twice", more.length === 47 && new Set(more).size === 47, more.length);
  check("(C) ⭐ no college stands in the table, and nothing filters by one", !/College [A-G]/.test(txt(m.$(".ccol-table"))) && !m.$$("#commons-root select").length, m.$$("#commons-root select").length);

  const b = m.count("Weld to the code.");
  check("(N) the count is a button a keyboard reaches, and says what it counts", b.tagName === "BUTTON" && b.tabIndex === 0 && txt(b) === "230" && b.getAttribute("aria-label") === "230 courses", b.outerHTML);
  const tip = () => m.$("#ccol-tip");
  for (const [how, on, off] of [["hover", () => b.dispatchEvent(new m.w.MouseEvent("mouseenter")), () => b.dispatchEvent(new m.w.MouseEvent("mouseleave"))], ["keyboard focus", () => b.focus(), () => b.blur()]]) {
    on();
    check("(N) ⭐ " + how + " shows the first names, and how many more there are", tip() && /WELD 1, Welding 1, College A/.test(txt(tip())) && /WELD 8, Welding 8, College A/.test(txt(tip())) && !/WELD 9,/.test(txt(tip())) && /and 222 more/.test(txt(tip())) && b.getAttribute("aria-describedby") === "ccol-tip", txt(tip()));
    off(); check("(N) and leaving puts them away: " + how, !tip());
  }
  b.focus(); b.dispatchEvent(new m.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  check("(N) Escape puts them away", !tip());

  /* The first row's names land late and redraw the page: a reader on a count stays on it, and a pointer's names do not stay behind. */
  const late = mount(); await late.go("slos"); late.count("Arc weld a joint.").focus(); late.$(".ccol-note button").click(); await late.settle(2);
  check("(N) a redraw keeps the focus on the count, with its names", late.w.document.activeElement === late.count("Arc weld a joint.") && /3 courses/.test(txt(late.$("#ccol-tip"))), late.w.document.activeElement.outerHTML.slice(0, 80));
  late.count("Arc weld a joint.").blur(); late.count("Arc weld a joint.").dispatchEvent(new late.w.MouseEvent("mouseenter")); late.$(".ccol-note button").click(); await late.settle(2);
  check("(N) ⭐ and no names stay behind when a redraw takes the number from under the pointer", !late.$("#ccol-tip"), txt(late.$("#ccol-tip")));

  b.focus(); b.click(); await m.settle(20);
  check("(P) a press opens the sidebar on that statement, the names put away and the focus on what it opened", /Weld to the code\./.test(txt(m.$(".ccol-side-h"))) && !tip() && m.w.document.activeElement.id === "ccol-used-h", [m.side().slice(0, 200), m.w.document.activeElement.outerHTML.slice(0, 80)]);
  check("(P) it says how many, at how many colleges", /230 courses at 7 colleges/.test(m.side()), m.side().slice(0, 200));
  const pages = [m.used().length];
  while (m.$("#ccol-used-more") && pages.length < 9) { m.$("#ccol-used-more").click(); await m.settle(20); pages.push(m.used().length); }
  check("(P) ⭐ every course by name, as many as the count says, a hundred at a time", pages.join() === "100,200,230" && new Set(m.used()).size === 230 && m.used()[229] === "WELD 230, Welding 230, College F" && m.used()[0] === "WELD 1, Welding 1, College A", [pages, m.used().slice(-1)]);
  m.count("Arc weld a joint.").click(); await m.settle(20);
  check("(P) a statement of three courses lists the three", m.used().length === 3 && /3 courses at 3 colleges/.test(m.side()) && !m.$("#ccol-used-more"), m.used());

  const find = m.$(".ccol-find"); find.value = "arc weld"; find.dispatchEvent(new m.w.Event("input", { bubbles: true })); await m.settle(20);
  check("(F) ⭐ Find looks in the statements' own words", m.titles().join() === "Arc weld a joint." && m.asked.some((u) => /outcome_statements/.test(u) && /statement=ilike\.\*arc weld\*/.test(u)), m.titles());

  await m.go("plos"); await m.settle(20);
  check("(P) ⭐ programs the same way, one control number told apart by its college", m.titles().join() === "Work safely." && txt(m.count("Work safely.")) === "3" && m.count("Work safely.").getAttribute("aria-label") === "3 programs" && m.used().length === 3 && /^Nursing, A\.S\. Degree, College B$/.test(m.used()[2]), m.used());
  check("(P) a list a department set says so once for its programs", m.side().split("Set by the department for all its programs.").length === 2 && /^Welding.*Set by the department/.test(m.used()[1]), m.used());

  const g = mount("one gone"); await g.go("slos"); g.count("Weld to the code.").click(); await g.settle(20);
  while (g.$("#ccol-used-more")) { g.$("#ccol-used-more").click(); await g.settle(20); }
  check("(P) a course taken out since last night's count is said, never dropped in silence", g.used().length === 229 && /1 course no longer on file\./.test(g.side()), g.side().slice(-300));
  const f = mount("names fail"); await f.go("slos"); f.count("Weld to the code.").click(); await f.settle(20);
  check("(P) a failed read keeps the first names, says so and offers the way back", f.used().length === 8 && /The full list could not be read\./.test(f.side()) && !!f.$("#ccol-used-again"), f.side().slice(0, 500));

  const old = mount("missing"); await old.go("slos");
  check("(T) ⭐ with no such table yet, the unique SLOs print a row for each course, and say so", old.titles().length === 2 && /One row per course, so a statement can repeat\./.test(txt(old.$("#commons-root"))) && !/could not be read/.test(txt(old.$("#commons-root"))) && !old.$("[data-count]") && /WELD 1, Welding 1, College A/.test(old.side()), txt(old.$("#commons-root")).slice(0, 400));
  check("(T) and no status there either", !/Not curated|Curate\b/.test(txt(old.$(".ccol-table")) + old.side()) && !old.$(".ccol-curate"));
  await old.go("plos");
  check("(T) ⭐ and the unique PLOs a row for each program", old.titles().length === 3 && /One row per program/.test(txt(old.$("#commons-root"))), old.titles());
  check("(T) the table is asked for once a visit, not on every list", old.asked.filter((u) => /outcome_statements/.test(u)).length <= 2, old.asked.filter((u) => /outcome_statements/.test(u)));

  let bad = 0;
  results.forEach((r) => { if (!r[1]) bad++; console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] ? "" : "  [" + JSON.stringify(r[2]) + "]")); });
  console.log((results.length - bad) + "/" + results.length + " passed"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
