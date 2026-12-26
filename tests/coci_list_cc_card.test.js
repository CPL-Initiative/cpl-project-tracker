// The common course's card in the Courses List's panel (coci_lookup.js ccCard).
//
// Its edits (the name, the common subject, a confirm) moved to the course editor in College Collections: retirement item 15,
// tests/cc_course_editor.test.js. Moving a course stays in SkyView, under the re-mint playbook.
//
// WHAT THIS GUARDS:
//   (1) a course's panel reads its common course from the reference's file, once, and shows it: name, discipline and
//       where it came from, credit, the units it joins, whether it is confirmed;
//   (2) ⭐ signed in or out, one link opens the course in the course editor; no edit words, no sign-in fold, no write;
//   (4) a confirmed course says so with its date and names no person;
//   (5) a save since the file was built is shown as said;
//   (6) a missing file names itself, and the tab writes no name and no second subject of a common course.
//   (7) the list holds local courses only: the common courses, one row each, are College Collections' Courses list.
//
// Run from repo root: `npm test` (or `node tests/coci_list_cc_card.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const EDITS = /^Rename$|discipline$|^Confirm |^Save |^Check alignment$/;
function txt(el) { return (el && el.textContent || "").trim().replace(/\s+/g, " "); }
const SRC = fs.readFileSync("coci_lookup.js", "utf8");
const LIST_SRC = fs.readFileSync("commons_list.js", "utf8");

const LOOKUP = {
  _built_at: "2026-07-09",
  colleges: ["American River College", "Rio Hondo College", "Cypress College "],
  rows: [
    [0, "CCC1", "ENGL", "300", "College Composition", 4, "C", "1501.00: English", "ENGL 100", "ENGL C1000", "ENGL M1001"],
    [1, "CCC2", "ENGL", "101", "Composition and Reading", 3, "C", "1501.00: English", "ENGL 100", "", "ENGL M1999"],
    [2, "CCC3", "ENGL", "100", "Freshman Composition", 4, "C", "1501.00: English", "", "", ""],
    [0, "CCC4", "CARPT", "111", "Tool and Equipment Applications", 1.5, "C", "0952.10: Carpentry", "", "", "CNST M1009"],
    [1, "CCC5", "CARP", "040K", "Rigging", 2, "C", "0952.10: Carpentry", "", "", ""],
    [1, "CCC6", "ESL", "010", "English Fundamentals", 0, "N", "4930.87: English as a Second Language", "", "", ""],
    [0, "CCC7", "WELD", "110", "Welding I", 3, "C", "0956.50: Welding Technology", "", "", ""],
    [1, "CCC8", "WELD", "101", "Intro to Welding", 3, "C", "0956.50: Welding Technology", "", "", ""],
    [1, "CCC9", "ESL", "020", "Conversation", 0, "E", "4930.87: English as a Second Language", "", "", ""]
  ]
};
const MEMBERS = {
  generated_at: "2026-11-01 05:18",
  colleges: ["American River College", "Rio Hondo College", "Cypress College", "Allan Hancock College"],
  members: {
    "ENGL M1001": [{ c: 0, cn: "CCC1" }, { c: 1, cn: "CCC2" }, { c: 2, cn: "CCC3" }],
    "CNST M1009": [{ c: 0, cn: "CCC4" }],
    "WELD M1109": [{ c: 0, cn: "CCC7" }, { c: 1, cn: "CCC8" }, { c: 3, cn: "CCCX" }],
    "MANF M1200": [{ c: 1, cn: "CCC8" }]
  }
};



const UC = { generated_at: "2026-11-04 17:00", mq_disciplines: ["Construction", "English", "Welding"], rows: [
  { kind: "Course", id: "ENGL M1001", title: "College Composition", disc: "English", credit: "Credit", units: 4, umin: 3, umax: 4, conf: 0.91,
    id_system: "M-ID", locked: false, flags: { reviewed: false }, reviewed_by: null, reviewed_at: "", dsrc: "subject_map" },
  { kind: "Course", id: "CNST M1009", title: "Tool and Equipment Applications", disc: "Construction", credit: "Credit", units: 1.5, conf: 0.6,
    id_system: "M-ID", locked: false, flags: { reviewed: false }, reviewed_by: null, reviewed_at: "", mt: 2, dsrc: "top_code" },
  { kind: "Course", id: "WELD M1109", title: "Welding I", disc: "Welding", credit: "Credit", units: 3, conf: 0.95,
    id_system: "C-ID", locked: true, flags: { reviewed: true }, reviewed_by: "curator@rccd.edu", reviewed_at: "2026-09-01" },
  // Check alignment's neighbors (7): common courses that share ENGL M1001's local subject code.
  { kind: "Course", id: "ENGL M1002", title: "Critical Thinking and Writing", disc: "English", subj: ["ENGL"], id_system: "M-ID" },
  { kind: "Course", id: "ENGL M1003", title: "Technical Writing", disc: "English", subj: ["ENGL"], id_system: "M-ID" },
  { kind: "Course", id: "CNST M1010", title: "Blueprint Reading", disc: "Construction", subj: ["ENGL", "CARP"], id_system: "M-ID" }] };
UC.rows[0].subj = ["ENGL"];

function tab(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="main-container"><div id="coci-lookup-root">Loading…</div></div></body></html>',
    { url: "https://example.org/#coci-lookup", runScripts: "dangerously" });
  const w = dom.window, calls = [], writes = [], reads = [];
  w.CPL_COCI_LOOKUP = JSON.parse(JSON.stringify(LOOKUP));
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    if (/kb_curation/.test(url) && init.method) {
      writes.push({ url: url, method: init.method, headers: init.headers || {}, body: JSON.parse(init.body || "null") });
      return Promise.resolve({ ok: !opts.refuse, status: opts.refuse || 201, json: () => Promise.resolve(null) });
    }
    if (/kb_curation/.test(url)) {
      reads.push(url);
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(opts.live || []))) });
    }
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
  };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    calls.push(s);
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = LIST_SRC; w.document.body.appendChild(e); }
    if (s === "unified_courses_members.js") w.CPL_UC_MEMBERS = JSON.parse(JSON.stringify(MEMBERS));
    if (s === "unified_courses_data.js" && !opts.noFile) w.CPL_UNIFIED_COURSES = JSON.parse(JSON.stringify(UC));
    setTimeout(cb, 0);
  } };
  const sess = opts.signedIn ? { email: "reviewer@rccd.edu", access_token: "tok.en.x" } : null;
  w.CPL_SESSION = { get: () => sess, isFresh: () => !!sess, ensureFresh: () => Promise.resolve(sess) };
  w.__mounts = [];
  w.CPL_REVIEWER_SIGNIN = { mountInto: function (m, o) { w.__mounts.push(o); m.appendChild(w.document.createElement("form")); } };
  const e = w.document.createElement("script"); e.textContent = SRC; w.document.body.appendChild(e);
  w.CPL_COCI_LOOKUP_TAB.activate();
  return { w, d: w.document, calls, writes, reads };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const P = "ccl-";
function bodyRows(d) { return Array.from(d.querySelectorAll("." + P + "table tbody tr")); }
function dataRows(d) { return bodyRows(d).filter((tr) => !tr.classList.contains(P + "band") && !tr.classList.contains(P + "editrow")); }
function heads(d) { return Array.from(d.querySelectorAll("." + P + "table thead th")).map((th) => txt(th.querySelector("." + P + "sort"))).filter(Boolean); }
function colOf(d, name) { return heads(d).findIndex((h) => h.indexOf(name) === 0); }
// The cell under a column, found by its name (the select box comes first).
function cell(tr, d, name) { return tr.children[colOf(d, name) + 1]; }
function titles(d) { return dataRows(d).map((tr) => txt(cell(tr, d, "Title"))); }
function word(d, re) { return Array.from(d.querySelectorAll("button")).find((b) => re.test(txt(b))); }
function input(w, node, v) { node.value = v; node.dispatchEvent(new w.Event("input")); }



async function until(fn, ms) { const end = Date.now() + (ms || 5000); while (!fn() && Date.now() < end) await sleep(10); return fn(); }
function panel(d) { return d.getElementById(P + "panel"); }
function titleBtn(d, title) { const tr = dataRows(d).find((x) => txt(cell(x, d, "Title")).indexOf(title) === 0); return tr && cell(tr, d, "Title").querySelector("button"); }
function pword(d, re) { const p = panel(d); return p && Array.from(p.querySelectorAll("button")).find((b) => re.test(txt(b))); }
async function openPanel(t, title, re) {
  await until(() => titleBtn(t.d, title));
  titleBtn(t.d, title).click();
  await until(() => panel(t.d) && re.test(txt(panel(t.d))));
}

(async () => {
  // ── (1) the card ──
  {
    const t = tab();
    await openPanel(t, "College Composition", /Confidence/);
    const p = txt(panel(t.d));
    check("(1) ⭐ the panel names the common course as the reference holds it", /Its common course: ENGL M1001\s*College Composition/.test(p), p.slice(0, 300));
    check("(1) its discipline and where it came from", /English, from its subject code/.test(p));
    check("(1) the units it joins", /3 to 4 units/.test(p));
    check("(1) an unconfirmed card shows its confidence and no not-yet line (S758, call 3)", /Confidence/.test(p) && !/Not confirmed by a person/.test(p) && !/Confirmed by/.test(p));
    check("(1) SkyView stays one word away", !!Array.from(panel(t.d).querySelectorAll("a")).find((a) => /Open ENGL M1001 in SkyView/.test(txt(a))));
    await openPanel(t, "Freshman Composition", /Freshman Composition/);
    await openPanel(t, "Tool and Equipment Applications", /Confidence/);
    check("(1) the reference's file is read once across panels", t.calls.filter((s) => s === "unified_courses_data.js").length === 1, t.calls.join(","));
    check("(1) a TOP-sourced discipline says it waits on a second signal", /from its TOP code, a last-in-line signal/.test(txt(panel(t.d))));
    // ── (2) its edits are the course editor's ──
    const link = panel(t.d).querySelector("a.ccl-cc-edit-link");
    check("(2) ⭐ one link opens this course in the course editor", !!link && link.getAttribute("href") === "#commons/lists/courses/job/course/CNST%20M1009" && /CNST M1009/.test(link.getAttribute("aria-label") || ""), link && link.outerHTML);
    check("(7) ⭐ one kind of row: the local courses, with no choice of common courses beside them", !!panel(t.d) && !t.d.querySelector('[aria-label="Rows"], .cplcoci-rows') && !/Every common course in the Common Course Reference/.test(txt(t.d.body)));
    check("(2) ⭐ signed out, no edit words and no sign-in fold", !pword(t.d, EDITS) && !panel(t.d).querySelector(".ccl-cc-signin") && t.w.__mounts.length === 0);
  }
  {
    const t = tab({ signedIn: true });
    await openPanel(t, "College Composition", /Confidence/);
    check("(2) ⭐ signed in, the same one link and no edit words", panel(t.d).querySelectorAll("a.ccl-cc-edit-link").length === 1 && !pword(t.d, EDITS) && !panel(t.d).querySelector("#ccl-rule-choice"));
    // ── (4) a confirmed course ──
    await openPanel(t, "Welding I", /Confidence/);
    check("(4) ⭐ a confirmed course says so with its date, and names no person", /Confirmed on 2026-09-01/.test(txt(panel(t.d))) && !/@/.test(txt(panel(t.d))), txt(panel(t.d)).slice(0, 300));
    check("(2) opening a card writes nothing", t.writes.length === 0, JSON.stringify(t.writes));
  }

  // ── (5) saved since the file ──
  {
    const t = tab({ live: [{ field: "unified_title", value: "Composition One", reviewer_email: "x@rccd.edu", reviewed_at: "2026-11-04" }] });
    await openPanel(t, "College Composition", /Saved in COBI/);
    check("(5) a save since the file was built shows as said", /Saved in COBI since this file was built: the name Composition One/.test(txt(panel(t.d))));
    // The List's own read of assigned courses (CN: rows, tests/coci_list_assign.test.js) is a different read; it is left out here.
    const cardReads = t.reads.filter((u) => !/course_id=like\.CN%3A/.test(u));
    check("(5) one read of the live rows per common course", cardReads.length === 1 && /course_id=eq\.ENGL%20M1001/.test(cardReads[0]), t.reads.join(" "));
  }

  // ── (6) the file fails; what the tab never writes ──
  {
    const t = tab({ noFile: true });
    await openPanel(t, "College Composition", /did not arrive/);
    check("(6) a missing file names itself", /unified_courses_data\.js\) did not arrive/.test(txt(panel(t.d))));
  }
  {
    check("(6) ⭐ this tab writes no name and no second subject of a common course", !/field: "unified_title"|field: "cross_listed_disciplines"/.test(SRC));
  }

  let pass = 0;
  for (const [n, ok, why] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  — " + why : "")); if (ok) pass++; }
  console.log("\ncoci_list_cc_card: " + pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})();
