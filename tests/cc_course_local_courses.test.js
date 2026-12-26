// A common course's local courses, in College Collections' details (retirement plan, item 15). The doubt round sends a reader to them ("Its row in the
// list shows them under Local courses"), and until now only the old Courses List had them. Guarded here:
//   (A) the 14 MB file is asked for on a press and never before, once a visit;
//   (B) the count, the college, the code, the title and the units read as the file has them, by college and then by code in number order;
//   (C) another course shows its own at once, and one with none says so;
//   (D) a file that cannot be read says so, and Try again asks again;
//   (E) a long list shows its first 40 and the rest on a press, and the next long one starts folded;
//   (F) Open in SkyView leads to the course's outline (Sam, 2026-12-25: SkyView stays);
//   (G) the round's words name an item the details really have;
//   (H) the committed file still has the shape this reads.
//   Run: node tests/cc_course_local_courses.test.js
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path"), vm = require("vm");
process.chdir(path.join(__dirname, ".."));
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim();
const settle = async () => { for (let i = 0; i < 60; i++) await new Promise((r) => setTimeout(r, 0)); };
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_save.js", "commons_canonical_lists.js"].map((f) => fs.readFileSync(f, "utf8"));
const many = (code, n) => Array.from({ length: n }, (_, i) => ({ c: 1, n: code + " " + (i + 1), t: "Section " + (i + 1), u: 3, p: "0956.50", cn: "CCC0009" + i }));
const MEMBERS = { generated_at: "2026-12-26 06:34", colleges: ["Cerritos College", "American River College"], topmap: { "0956.50": "Welding Technology" }, members: {
  "WELD M1005": [{ c: 0, n: "WELD 120", t: "Pipe Welding", u: 4, p: "0956.50", cn: "CCC000111111" }, { c: 1, n: "WELD 30", t: "Pipe  Welding III", u: 1, p: "0956.50", cn: "CCC000222222" }, { c: 1, n: "WELD 4", t: "Welding Lab", u: 0, p: "0956.50", cn: "CCC000333333" }],
  "WELD M1006": [{ c: 0, n: "WELD 7", t: "Blueprints", u: 2, p: "0956.50", cn: "CCC000444444" }], "WELD M1008": many("WELD", 41), "WELD M1009": many("WLD", 45) } };
const INDEX = "window.CPL_UC_INDEX = " + JSON.stringify(["WELD M1005", "WELD M1006", "WELD M1007", "WELD M1008", "WELD M1009"].map((id, i) => [id, "Welding " + i, "WELD", "Course", 3])) + ";";

function mount(opts) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/courses", runScripts: "dangerously" }), w = dom.window, store = { cpl_team_pass: "phrase" };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const s = { email: "reviewer@example.org", access_token: "t" }, asked = [];
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k", Authorization: "Bearer k" }, x || {}) };
  w.CPL_TABS = { assetUrl: (u) => u, loadScript: (src, name, done) => { asked.push(src); setTimeout(() => { if (name === "CPL_UC_MEMBERS" && !(opts.fail && opts.fail-- > 0)) w[name] = MEMBERS; done(); }, 0); } };
  const answer = (ok, t) => Promise.resolve({ ok, status: ok ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(t), json: () => Promise.resolve(JSON.parse(t || "null")) });
  w.fetch = (url) => { const u = String(url); return /supabase\.co/.test(u) ? answer(true, "[]") : /unified_courses_index\.js/.test(u) ? answer(true, INDEX) : answer(false, ""); };
  SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
  const d = w.document, box = () => d.querySelector("[data-member-courses]");
  return { d, asked: () => asked.filter((x) => x === "unified_courses_members.js").length, box, lines: () => Array.from(box().querySelectorAll("p")).map(txt), button: (id) => d.getElementById(id),
    boot: async () => { await w.CPL_CANONICAL_LISTS.boot(d.getElementById("commons-root"), "courses"); await settle(); },
    open: async (id) => { const tr = Array.from(d.querySelectorAll("#ccol-panel tbody tr")).find((x) => txt(x).indexOf(id) >= 0); (tr.querySelector("button, a") || tr).click(); await settle(); },
    press: async (b) => { b.click(); await settle(); } };
}

(async function () {
  const p = mount({}); await p.boot(); await p.open("WELD M1005");
  check("(A) ⭐ the details offer the local courses and load nothing for them yet", !!p.button("ccol-course-members") && txt(p.button("ccol-course-members")) === "Show its local courses" && p.asked() === 0, p.box() && txt(p.box()));
  await p.press(p.button("ccol-course-members"));
  check("(B) ⭐ how many, at how many colleges, then one line each: by college, by code in number order, units where there are any", p.lines().join("|") === "3 local courses at 2 colleges.|American River College: WELD 4 Welding Lab|American River College: WELD 30 Pipe Welding III, 1 unit|Cerritos College: WELD 120 Pipe Welding, 4 units", p.lines().join("|"));
  check("(B) no TOP code and no control number is shown", !/0956|CCC000/.test(txt(p.box())));
  await p.open("WELD M1006");
  check("(C) ⭐ another course shows its own at once", p.lines().join("|") === "1 local course at 1 college.|Cerritos College: WELD 7 Blueprints, 2 units", p.lines().join("|"));
  await p.open("WELD M1007");
  check("(C) one with none says so", p.lines().join("|") === "No local course is under this number today.", p.lines().join("|"));
  await p.open("WELD M1008");
  check("(E) ⭐ a long list shows its first 40 and says how many there are", p.lines().length === 41 && /^41 local courses at 1 college\.$/.test(p.lines()[0]) && txt(p.button("ccol-course-members-all")) === "Show all 41 local courses", p.lines().length + " " + txt(p.button("ccol-course-members-all")));
  await p.press(p.button("ccol-course-members-all"));
  check("(E) the press shows the rest", p.lines().length === 42 && !p.button("ccol-course-members-all"), String(p.lines().length));
  await p.open("WELD M1009");
  check("(E) the next long one starts folded", p.lines().length === 41 && !!p.button("ccol-course-members-all"), String(p.lines().length));
  check("(A) ⭐ the file was asked for once", p.asked() === 1, String(p.asked()));
  const sky = Array.from(p.d.querySelectorAll("#ccol-panel a, #commons-root a")).find((a) => txt(a) === "Open in SkyView");
  check("(F) ⭐ Open in SkyView leads to this course's outline, in a new tab and by name", !!sky && sky.getAttribute("href") === "prototype/skyview.html#outline/WELD%20M1009" && sky.target === "_blank" && /WELD M1009.*new tab/.test(sky.getAttribute("aria-label") || ""), sky && sky.outerHTML);
  check("(G) ⭐ the round's words name an item the details have", /Its row in the list shows them under Local courses\./.test(SRC[1]) && Array.from(p.d.querySelectorAll("#commons-root dt, #commons-root .ccol-dt, #commons-root h4, #commons-root h5")).some((x) => txt(x) === "Local courses"), Array.from(p.d.querySelectorAll("#commons-root dt")).map(txt).join("|"));

  const f = mount({ fail: 1 }); await f.boot(); await f.open("WELD M1005"); await f.press(f.button("ccol-course-members"));
  check("(D) ⭐ a file that cannot be read says so and offers to try again", f.lines().join("|") === "The local courses could not be read." && txt(f.button("ccol-course-members")) === "Try again", txt(f.box()));
  await f.press(f.button("ccol-course-members"));
  check("(D) and trying again reads them", /^3 local courses at 2 colleges\./.test(txt(f.box())) && f.asked() === 2, txt(f.box()).slice(0, 90));

  /* (H) the committed file */
  const box = { window: {} }; vm.runInNewContext(fs.readFileSync("unified_courses_members.js", "utf8"), box);
  const M = box.window.CPL_UC_MEMBERS, ids = Object.keys(M.members), odd = ids.filter((id) => !M.members[id].every((c) => typeof c.n === "string" && typeof c.t === "string" && M.colleges[c.c]));
  check("(H) ⭐ in the committed file every local course has a code, a title and a college", ids.length > 15000 && odd.length === 0, ids.length + " courses, " + odd.length + " odd: " + odd.slice(0, 3).join(", "));

  let pass = 0;
  for (const [n, ok, why] of results) { if (ok) pass++; console.log((ok ? "ok    " : "FAIL  ") + n + (ok ? "" : "  — " + why)); }
  console.log("\ncc_course_local_courses: " + pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})();
