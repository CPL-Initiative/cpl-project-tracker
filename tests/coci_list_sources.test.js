// The College Courses list reads two shapes of its own files: the one built by hand until January 2027, and the one the
// daily build makes from then on (kb/_build_coci_lookup.py, S881). The page ships before the first nightly build, and a
// browser may hold an older file, so the same courses are read here in both. Guards:
//   (1) a course with no control number (NULL in the older file, blank in the new one) is a course with none: it never
//       stands on another course's common course, and it says so in words;
//   (2) courses under one control number each stand on the common course that lists their own code;
//   (3) a description is the course's own: the page asks for the course's key first, then its number, and a course with
//       none says so (the older file holds one text per number, so there it still shows that one);
//   (4) the lede names the day of COCI's export where the file carries it, and no day where it does not;
//   (5) "Older M-ID" shows where the list and the site disagree, and the new files leave none;
//   (6) CPL Pathways writes a description's key as the builder does (tests/fixtures/course_text_keys.json).
// Run from repo root: `npm test` (or `node tests/coci_list_sources.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, got) { results.push([name, !!cond]); if (!cond && got !== undefined) console.log("    " + name + ": " + JSON.stringify(got).slice(0, 400)); }
function txt(el) { return (el && el.textContent || "").trim().replace(/\s+/g, " "); }
const read = (f) => fs.readFileSync(f, "utf8");
const SRC = read("coci_lookup.js"), WORDS_SRC = read("outcome_source_words.js") + "\n" + read("outcome_read_order.js"), LIST_SRC = read("commons_list.js");
const VECTORS = JSON.parse(read("tests/fixtures/course_text_keys.json"));

const COLLEGES = ["Alpha College", "Compton College", "San Jose City College", "Citrus College", "College of the Desert"];
const row = (c, ctrl, subj, num, title, mid) => [c, ctrl, subj, num, title, 3, "C", "1501.00: English", "", "", mid];
const SJ = "CCC000591769";
// Today's file: NULL is a number, one id per number, the false Citrus copy, and one text per number.
const OLD = { _built_at: "2026-12-31", colleges: COLLEGES, rows: [
  row(0, "CCC000000001", "ENGL", "1A", "College Composition", "ENGL M9001"),
  row(0, "NULL", "COUN", "6", "College Success", "WEXP M1001"),
  row(0, "NULL", "THTR", "193", "Rehearsal", "WEXP M1001"),
  row(1, "NULL", "COSM", "95", "Salon Work Experience", "WEXP M1001"),
  row(2, SJ, "KIN", "010A", "Soccer I", "KINE M1001"), row(2, SJ, "KIN", "010B", "Soccer II", "KINE M1001"), row(2, SJ, "KIN", "010C", "Soccer III", "KINE M1001"),
  row(3, "CCC000000011", "ARCH", "202", "Second Year Design 2", "ARCH M1001"), row(4, "CCC000000011", "ARCH", "202", "Architectural Design Fundamentals 4", "ARCH M1001")] };
const OLD_TEXTS = { E: { CCC000000001: "Students write essays." }, C: { "NULL": "Study skills for the first year." }, T: {}, K: { [SJ]: "More soccer." }, A: { CCC000000011: "Studio." } };
// The same courses as the nightly build writes them.
const NEW = { _built_at: "2027-01-02", _as_of: "2026-05-21", colleges: COLLEGES, rows: [
  row(0, "", "COUN", "6", "College Success", "COUN M1001"),
  row(0, "CCC000000001", "ENGL", "1A", "College Composition", "ENGL M1001"),
  row(0, "", "THTR", "193", "Rehearsal", ""),
  row(1, "", "COSM", "95", "Salon Work Experience", "WEXP M1001"),
  row(2, SJ, "KIN", "010A", "Soccer I", "KINE M1001"), row(2, SJ, "KIN", "010B", "Soccer II", "KINE M1002"), row(2, SJ, "KIN", "010C", "Soccer III", "KINE M1003"),
  row(4, "CCC000000011", "ARCH", "202", "Second Year Design 2", "ARCH M1001")] };
const NEW_TEXTS = { E: { CCC000000001: "Students write essays." }, C: { "|Alpha College|COUN6": "Study skills for the first year.", "|Compton College|COSM95": "Work in a salon." }, T: {},
  K: { [SJ + "|San Jose City College|KIN010A"]: "First steps in soccer.", [SJ + "|San Jose City College|KIN010B"]: "More soccer." }, A: { CCC000000011: "Studio." } };
// The site's file, the same beside both: it names Compton's COSM 95 by its code, and no other course with no number.
const MEMBERS = { generated_at: "2027-01-01 07:40", colleges: COLLEGES.concat(["Beta College", "San Jose City College "]), members: {
  "ENGL M1001": [{ c: 0, cn: "CCC000000001", n: "ENGL 1A" }, { c: 5, cn: "CCC000000051", n: "ENG 1" }],
  "WEXP M1001": [{ c: 1, cn: "NULL", n: "COSM 95" }, { c: 5, cn: "CCC000000052", n: "WEE 1" }],
  "KINE M1001": [{ c: 2, cn: SJ, n: "KIN 010A" }, { c: 5, cn: "CCC000000053", n: "PE 1" }, { c: 5, cn: "CCC000000054", n: "PE 2" }],
  "KINE M1002": [{ c: 2, cn: SJ, n: "KIN 010B" }], "KINE M1003": [{ c: 6, cn: SJ, n: "KIN 010C" }],
  "ARCH M1001": [{ c: 4, cn: "CCC000000011", n: "ARCH 202" }] } };

function tab(list, texts) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="main-container"><div id="coci-lookup-root">Loading…</div></div></body></html>',
    { url: "https://example.org/#coci-lookup", runScripts: "dangerously" });
  const w = dom.window, calls = [];
  w.CPL_COCI_LOOKUP = JSON.parse(JSON.stringify(list));
  w.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    calls.push(s);
    const shard = /^coci_lookup_desc_(.)\.js$/.exec(s);
    if (shard && texts[shard[1]]) { w.CPL_COCI_DESC = w.CPL_COCI_DESC || {}; w.CPL_COCI_DESC[shard[1]] = texts[shard[1]]; }
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = LIST_SRC; w.document.body.appendChild(e); }
    if (s === "unified_courses_members.js") w.CPL_UC_MEMBERS = MEMBERS;
    setTimeout(cb, 0);
  } };
  [WORDS_SRC, SRC].forEach((src) => { const e = w.document.createElement("script"); e.textContent = src; w.document.body.appendChild(e); });
  w.CPL_COCI_LOOKUP_TAB.activate();
  return { w, d: w.document, calls };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(ok) { for (let i = 0; i < 150 && !ok(); i++) await sleep(20); return ok(); }
const P = "ccl-";
const word = (d, re) => Array.from(d.querySelectorAll("button")).find((b) => re.test(txt(b)));

/* What the page holds for each course: its common courses, the older id, the number, and its description on hover. */
async function shown(list, texts) {
  const t = tab(list, texts);
  await until(() => t.d.querySelector(".ccl-title-t"));
  const rows = t.w.CPL_COCI_LOOKUP_TAB._listBuild().rows, out = {};
  const spans = Array.from(t.d.querySelectorAll(".ccl-title-t"));
  for (const r of rows) {
    const s = spans.find((x) => x.getAttribute("data-college") === r.college && x.getAttribute("data-subj") === r.subj && x.getAttribute("data-num") === r.num);
    if (s) { s.dispatchEvent(new t.w.MouseEvent("mouseover", { bubbles: true })); }
    await until(() => s && (s.closest("button, a") || s).getAttribute("title"));
    out[r.college + " " + r.subj + " " + r.num] = { mids: r.mids, was: r.was, ctrl: r.ctrl, named: r.named, text: s ? (s.closest("button, a") || s).getAttribute("title") : null, title: r.title };
  }
  return Object.assign(t, { at: out, lede: txt(t.d.querySelector(".cplcoci-lede")), page: txt(t.d.getElementById("coci-lookup-root")) });
}

(async () => {
  const NONE = "No catalog description is on file for this course.", K = "San Jose City College KIN 010";
  const old = await shown(OLD, OLD_TEXTS), now = await shown(NEW, NEW_TEXTS);
  check("both files draw every course they hold", Object.keys(old.at).length === 9 && Object.keys(now.at).length === 8, [Object.keys(old.at).length, Object.keys(now.at).length]);

  // (1) no control number
  for (const [name, t] of [["today's files", old], ["the new files", now]]) {
    const coun = t.at["Alpha College COUN 6"], thtr = t.at["Alpha College THTR 193"], cosm = t.at["Compton College COSM 95"];
    check("(1) " + name + ": the three read as courses with no number", [coun, thtr, cosm].every((x) => x.ctrl === ""), [coun.ctrl, thtr.ctrl, cosm.ctrl]);
    check("(1) " + name + ": only the course the site's file names by its code stands on WEXP M1001", cosm.mids.join() === "WEXP M1001" && !coun.mids.includes("WEXP M1001") && thtr.mids.length === 0, [coun.mids, thtr.mids, cosm.mids]);
    // (2) one number, three courses
    check("(2) " + name + ": each course under one number stands on its own common course", ["A", "B", "C"].map((x) => t.at[K + x].mids.join("+")).join() === "KINE M1001,KINE M1002,KINE M1003", ["A", "B", "C"].map((x) => t.at[K + x].mids));
  }
  check("(1) the new file's own id stands for a course the site's file leaves out", now.at["Alpha College COUN 6"].mids.join() === "COUN M1001", now.at["Alpha College COUN 6"].mids);

  // (3) the descriptions
  check("(3) the new files: each course under one number shows its own text, and one with none says so",
    [now.at[K + "A"].text, now.at[K + "B"].text, now.at[K + "C"].text].join("|") === "First steps in soccer.|More soccer.|" + NONE, [now.at[K + "A"].text, now.at[K + "B"].text, now.at[K + "C"].text]);
  check("(3) the new files: so does a course with no number", now.at["Alpha College COUN 6"].text === "Study skills for the first year." && now.at["Compton College COSM 95"].text === "Work in a salon."
    && now.at["Alpha College THTR 193"].text === NONE, [now.at["Alpha College COUN 6"].text, now.at["Compton College COSM 95"].text, now.at["Alpha College THTR 193"].text]);
  check("(3) today's files: a number's text still shows, and NULL's shows for no one", old.at["Alpha College ENGL 1A"].text === "Students write essays." && old.at[K + "B"].text === "More soccer."
    && old.at["Alpha College COUN 6"].text === NONE && old.at["Compton College COSM 95"].text === NONE, [old.at["Alpha College ENGL 1A"].text, old.at[K + "B"].text, old.at["Alpha College COUN 6"].text, old.at["Compton College COSM 95"].text]);

  // (4) the day
  check("(4) the new files: the lede gives the day of COCI's export", /^Every local course in COCI as of May 21, 2026, one row each: 8 at 5 colleges\./.test(now.lede), now.lede);
  check("(4) today's files name no day, and never the day they were built", /^Every local course in COCI, one row each: 9 at 5 colleges\./.test(old.lede) && !/December 31|2026-12-31|January 2/.test(old.page + now.page), old.lede);

  // (5) the older id
  check("(5) today's files: a course that moved since keeps its older id beside it", old.at["Alpha College ENGL 1A"].was === "ENGL M9001" && old.at["Alpha College ENGL 1A"].mids.join() === "ENGL M1001", old.at["Alpha College ENGL 1A"]);
  check("(5) a course with no number carries no older id: the one the file gives is another course's", ["Alpha College COUN 6", "Alpha College THTR 193", "Compton College COSM 95"].every((k) => !old.at[k].was && !now.at[k].was));
  check("(5) the new files leave none, and the page says nothing about one", Object.values(now.at).every((x) => !x.was) && !/older M-ID/i.test(now.page), Object.values(now.at).filter((x) => x.was));

  // the words in the panel
  for (const [name, t] of [["today's files", old], ["the new files", now]]) {
    const s = Array.from(t.d.querySelectorAll(".ccl-title-t")).find((x) => x.getAttribute("data-num") === "193");
    if (!s) { check("(1) " + name + ": the title of THTR 193 carries its course's keys", false); continue; }
    (s.closest("button") || s).click();
    await until(() => t.d.querySelector("[data-assign-blocked]"));
    const p = t.d.querySelector("." + P + "panel") || t.d.getElementById("coci-lookup-root");
    check("(1) " + name + ": the panel says the course has no number and cannot be assigned here", /No control number/.test(txt(p)) && !/NULL/.test(txt(p))
      && !!p.querySelector("[data-assign-blocked='nokey']") && !p.querySelector("[data-assign-blocked='shared']"), txt(p).slice(0, 300));
  }

  // (6) the key, as each page writes it
  const pathways = read("cpl_pathways.js"), from = pathways.indexOf("  function withCociDesc("), to = pathways.indexOf("  function fillCourseDesc(");
  check("(6) CPL Pathways' reader is found", from > 0 && to > from);
  const asks = (win) => new Function("window", pathways.slice(from, to) + "; return withCociDesc;")(win);
  const bad = [];
  VECTORS.cases.forEach((v) => {
    const letter = v.subject.charAt(0).toUpperCase(), both = { [v.key]: "its own", [v.number]: "the number's" };
    let got = null, fell = null;
    asks({ CPL_COCI_DESC: { [letter]: both } })(v.college, v.subject + " " + v.course_number, v.number, (d) => { got = d; });
    asks({ CPL_COCI_DESC: { [letter]: { [v.number]: "the number's" } } })(v.college, v.subject + " " + v.course_number, v.number, (d) => { fell = d; });
    if (got !== "its own" || fell !== "the number's") bad.push([v.key, got, fell]);
  });
  check("(6) CPL Pathways asks for the course's own key first, then the number", VECTORS.cases.length >= 3 && !bad.length, bad);
  const V = VECTORS.cases.concat(VECTORS.no_number), names = V.map((v) => v.college), shards = {};
  V.forEach((v) => { const L = v.subject.charAt(0).toUpperCase(); shards[L] = Object.assign(shards[L] || {}, { [v.key]: "its own" }); if (v.number !== "NULL") shards[L][v.number] = "the number's"; });
  const keyed = await shown({ _built_at: "2027-01-02", colleges: names, rows: V.map((v, i) => row(i, v.number, v.subject, v.course_number, "Course " + i, "")) }, shards);
  const wrong = Object.keys(keyed.at).filter((k) => keyed.at[k].text !== "its own");
  check("(6) the list asks for the same keys", Object.keys(keyed.at).length === V.length && !wrong.length, wrong.map((k) => [k, keyed.at[k].text]));

  const bads = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "  ✓ " : "  ✗ ") + r[0]));
  console.log("\ncoci_list_sources: " + (results.length - bads.length) + "/" + results.length + " checks passed");
  process.exit(bads.length ? 1 : 0);
})();
