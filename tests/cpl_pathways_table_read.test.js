// CPL Pathways reads its catalog records from program_requirement_records.
//
// Sam, Open Asks Sheet 65 card 2, 2026-10-11, in chat to S366: "Read from the table
// (Recommended)". CPL Pathways reads a program's record from the table when a reader
// opens it; the table's read policy decides who sees what (the public reads checked
// records, a reviewer signed in with the magic link reads every record, an unchecked
// one says so); the pilot file (cpl_pathways_roep_data.js) stays as the offline tier,
// and no file is written per college.
//
// Guards the failure modes:
//   (a) when the table answers, the colleges' Lists hold the table's programs, never the
//       file's: before this change the public saw the file's unchecked pilot programs
//       whatever the table allowed (fails on the old file);
//   (b) a signed-out page reads with the anon key; a reviewer's fresh session reads
//       with the reviewer's token, and an unchecked record reads Beta draft in its List;
//   (c) opening a program reads that one record, by college and control number, and
//       renders it; the row's `checked` wins over the display build's copy;
//   (d) a failed record read shows the file's copy and says why, or, with no copy,
//       says the read failed (never a blank or a zero);
//   (e) a failed list read falls back to the file's programs and says so;
//   (f) a later pick wins over a slower earlier read;
//   (g) a reviewer signing in re-reads the list and keeps the pathway shown, and the
//       records already read are dropped;
//   (h) the tab never waits on the table: it renders at once, and a list that lands
//       later re-renders it with the reader's pick kept;
//   (l) a slow table: until the list answers, a college's Pathways card and List say
//       "Reading <college>'s programs…" and never show the pilot file's count or rows
//       (Cerritos read 7 for about 20 seconds, then 308: #4391); its course maps stay;
//   (m) the list shows as soon as its pages are in, before the counts; the CPL here
//       figure says Reading until the counts land, then fills (#4391).

const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");

const ANON = /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.exec(SRC)[0];
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle(n) { for (let i = 0; i < (n || 6); i++) await tick(); }

function freshWindow(fetchImpl, session) {
  const dom = new JSDOM(`<body><div id="cpl-pathways-root"></div></body>`, { runScripts: "outside-only", url: "https://example.org/#cpl-pathways" });
  const w = dom.window;
  w.eval(DATA);
  w.eval(ROEP);
  w.Element.prototype.scrollIntoView = function () {};
  if (session) {
    w.CPL_SESSION = {
      get: () => session.current,
      isFresh: (s) => !!(s && s.access_token),
      ensureFresh: () => Promise.resolve(session.current),
      authHeaders: (extra) => Object.assign({ apikey: ANON, Authorization: "Bearer " + ((session.current && session.current.access_token) || ANON) }, extra || {}),
    };
  }
  if (fetchImpl) w.fetch = fetchImpl;
  w.eval(SRC);
  DRIVE.withPage(w);
  DRIVE.withList(w);
  w.scrollTo = function () {};
  return w;
}

const FILE = (() => {
  const w = new JSDOM("", { runScripts: "outside-only" }).window;
  w.eval(ROEP);
  return w.CPL_PATHWAYS_ROEP.programs;
})();
const checkedFile = FILE.find((p) => p.display.checks.checked);
const uncheckedFile = FILE.find((p) => !p.display.checks.checked);
// Two programs only the table holds: one checked, one not.
const T1 = { college: "Norco College", control_number: "90001", program_title: "Table Program One", award: "Associate in Science", checked: true };
const T2 = { college: "Long Beach City College", control_number: "90002", program_title: "Table Program Two", award: "Certificate of Achievement", checked: false };
function fullRow(idx, base) {
  return Object.assign({}, idx, {
    catalog_year: base.catalog_year, source_url: base.source_url, measure: base.measure,
    record: base.record, display: JSON.parse(JSON.stringify(base.display)),
  });
}

// A table stub: the list read answers per role, the record read answers by key.
function tableStub(opts) {
  const calls = [];
  const o = opts || {};
  function reply(body, status) {
    return Promise.resolve({ ok: !status || status < 400, status: status || 200, json: () => Promise.resolve(body) });
  }
  const f = function (url, init) {
    const auth = (init && init.headers && init.headers.Authorization) || "";
    const reviewer = auth !== "Bearer " + ANON;
    calls.push({ url, auth, reviewer });
    if (/program_source_registry/.test(url)) return reply([{ college: "Norco College", catalog_platform: "courseleaf" }]);
    // The college's own read for its List figures and status line (no control number): answered empty.
    if (/program_requirement_records/.test(url) && /college=eq\./.test(url) && !/control_number=eq\./.test(url)) return reply([]);
    if (/program_requirement_records/.test(url) && /college=eq\./.test(url)) {
      if (o.recordFail) return reply({ message: "boom" }, 503);
      if (o.hold) return new Promise((res) => o.hold.push(() => res({ ok: true, status: 200, json: () => Promise.resolve(o.rowFor(url)) })));
      return reply(o.rowFor ? o.rowFor(url) : []);
    }
    if (/program_requirement_records/.test(url)) {
      if (o.indexFail) return reply({ message: "boom" }, 500);
      const rows = reviewer ? (o.reviewerIndex || []) : (o.anonIndex || []);
      if (o.indexHold) return new Promise((res) => o.indexHold.push(() => res({ ok: true, status: 200, json: () => Promise.resolve(rows) })));
      return reply(rows);
    }
    return reply([]);
  };
  f.calls = calls;
  return f;
}
// The new format (Sam, 2026-11-06: "Require college first"): a record is listed in its college's List and opened by
// its title. recordTexts reads each college's catalog-record rows as the old selector's options read
// ("<college> — <title>", and " (not yet confirmed)" for a Beta draft).
// The number a List chip shows ("CPL here (5,499)"), read from the chip's own words; null when no chip carries one.
function chipN(root, label) {
  const hit = [...root.querySelectorAll("#cplpwl-filters button, #cplpwl-filters span")].map((n) => n.textContent)
    .map((t) => new RegExp("^" + label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\(([\\d,]+)\\)$").exec(t)).find(Boolean);
  return hit ? Number(hit[1].replace(/,/g, "")) : null;
}
const COLLEGES = () => [...new Set(FILE.map((p) => p.college).concat([T1.college, T2.college]))];
function recordTexts(w, root, colleges) {
  const out = [];
  (colleges || COLLEGES()).forEach((c) => {
    if (!DRIVE.chooseCollege(w, root, c)) return;
    DRIVE.titleButtons(root).forEach((b) => {
      const rec = b.closest("tr").lastChild.textContent.trim();
      if (rec === "Confirmed" || rec === "Beta draft") out.push(c + " — " + b.textContent + (rec === "Beta draft" ? " (not yet confirmed)" : ""));
    });
  });
  return out;
}
// The program on screen: its name in the header, how many of its courses are drawn, and what the page says of the record.
function onScreen(root) {
  const p = DRIVE.pageParts(root), src = root.querySelector(".cplpy-source");
  return { title: p.title, cards: p.tiles.length, says: src ? src.textContent : "", main: (root.querySelector(".cplpy-main") || { textContent: "" }).textContent };
}
function pickRecord(w, root, title) {
  if (DRIVE.openPathway(w, root, null, title)) return true;
  for (const c of COLLEGES()) if (DRIVE.openPathway(w, root, c, title)) return true;
  return false;
}

(async () => {
  // ── (a) + (b) signed out: the public list is the table's checked programs ──
  {
    const f = tableStub({ anonIndex: [T1], reviewerIndex: [T1, T2] });
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root = w.document.getElementById("cpl-pathways-root");
    const opts = recordTexts(w, root);
    check("(a) the Lists hold the table's programs", opts.length === 1 && /Norco College — Table Program One/.test(opts[0]), opts);
    check("(a) and none of the pilot file's", !opts.some((t) => t.indexOf(uncheckedFile.title) >= 0 || t.indexOf(checkedFile.title) >= 0), opts);
    check("(a) a checked program carries no mark", !/not yet confirmed/.test(opts[0] || "x"), opts[0]);
    const listCall = f.calls.find((c) => /program_requirement_records\?select=/.test(c.url) && !/college=eq/.test(c.url));
    check("(b) a signed-out page reads the list with the anon key", !!listCall && !listCall.reviewer, listCall && listCall.auth);
    // The light columns only: a path into display on an OFFSET page evaluates every skipped row, and the last pages ran
  // past anon's statement timeout (#3461 page finding 5). The counts come after, by key (k).
  check("(b) the list read asks for the light columns only, nothing out of display", !!listCall && (function (sel) {
    return sel === "college,control_number,program_title,award,checked" && !/(^|,)(record|display|counts)/.test(sel);
  })(listCall.url.split("select=")[1].split("&")[0]), listCall && listCall.url);
  }

  // ── (b) a reviewer: every record, the unchecked one marked ──
  {
    const session = { current: { email: "reviewer@example.org", access_token: "user-token" } };
    const f = tableStub({ anonIndex: [T1], reviewerIndex: [T1, T2] });
    const w = freshWindow(f, session);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root = w.document.getElementById("cpl-pathways-root");
    const opts = recordTexts(w, root);
    check("(b) a reviewer reads with the session's token", f.calls.some((c) => c.reviewer && /program_requirement_records/.test(c.url)));
    check("(b) a reviewer sees every record", opts.length === 2, opts);
    check("(b) an unchecked record says so", opts.some((t) => /Table Program Two/.test(t) && /\(not yet confirmed\)$/.test(t)), opts);
  }

  // ── (c) opening a program reads that one record ──
  {
    const session = { current: { email: "reviewer@example.org", access_token: "user-token" } };
    const f = tableStub({
      anonIndex: [T1], reviewerIndex: [T1, T2],
      rowFor: (url) => (/control_number=eq\.90002/.test(url) ? [fullRow(T2, checkedFile)] : [fullRow(T1, uncheckedFile)]),
    });
    const w = freshWindow(f, session);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root = w.document.getElementById("cpl-pathways-root");
    const before = f.calls.length;
    pickRecord(w, root, "Table Program Two");
    check("(c) the page says it is reading, under the program's name", onScreen(root).title === "Table Program Two" && /Reading its courses from the college’s record/.test(onScreen(root).main) && !onScreen(root).cards, onScreen(root));
    await settle();
    const rec = f.calls.slice(before).filter((c) => /control_number=eq\./.test(c.url));
    check("(c) one record read, by college and control number", rec.length === 1
      && /college=eq\.Long%20Beach%20City%20College/.test(rec[0].url) && /control_number=eq\.90002/.test(rec[0].url), rec.map((c) => c.url));
    check("(c) it asks for the record and its display", rec.length === 1 && /record/.test(rec[0].url) && /display/.test(rec[0].url));
    const card = onScreen(root);
    check("(c) the record renders", card.title === "Table Program Two" && card.cards > 0, card);
    check("(c) the row's checked wins over the build's copy (built checked, row unchecked)",
      /Confidence \d+ of 100/.test(card.says) && !/Not yet confirmed|Checked record/.test(card.says), card.says);
    // opening it again reads nothing
    const n = f.calls.length;
    pickRecord(w, root, "Table Program One");
    await settle();
    pickRecord(w, root, "Table Program Two");
    await settle();
    check("(c) a record read once is not read again", f.calls.filter((c, i) => i >= n && /control_number=eq\.90002/.test(c.url)).length === 0);
    pickRecord(w, root, "Table Program One");
    await settle();
    const card1 = onScreen(root);
    check("(c) a checked row reads as checked though its build said not", card1.title === "Table Program One" && /Checked record/.test(card1.says), card1.says);
    check("(c) the record checks name the registry's platform", /CourseLeaf reading procedure/.test((root.querySelector(".cplpy-review") || { textContent: "" }).textContent), root.querySelector(".cplpy-review") && root.querySelector(".cplpy-review").textContent.slice(0, 300));
  }

  // ── (d) a failed record read ──
  {
    const fileRow = { college: checkedFile.college, control_number: checkedFile.control_number, program_title: checkedFile.title, award: checkedFile.award, checked: true };
    const f = tableStub({ anonIndex: [fileRow, T1], recordFail: true });
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root = w.document.getElementById("cpl-pathways-root");
    pickRecord(w, root, checkedFile.title);
    await settle();
    const note = root.querySelector(".cplpy > .cplpy-note"), CODES = /answered|\(|display build|[0-9a-f]{12}/;
    check("(d) with a file copy, the copy renders", onScreen(root).cards > 0, onScreen(root));
    check("(d) and a visitor reads one plain sentence, with no error and no build", !!note && note.textContent === "The live record could not be read just now, so this is a saved copy.", note && note.textContent);
    pickRecord(w, root, "Table Program One");
    await settle();
    const tried = (r) => [...r.querySelectorAll(".cplpy-main button")].some((b) => b.textContent === "Try again");
    check("(d) with no copy, the page says the read failed, in plain words, and offers to try again", onScreen(root).title === "Table Program One" && /record could not be read just now\./.test(onScreen(root).main) && !CODES.test(onScreen(root).main)
      && !onScreen(root).cards && tried(root), onScreen(root));
    w.close();

    // A signed-in reader keeps what failed, and the build the copy came from.
    const session = { current: { email: "reviewer@example.org", access_token: "user-token" } };
    const w2 = freshWindow(tableStub({ anonIndex: [fileRow, T1], reviewerIndex: [fileRow, T1], recordFail: true }), session);
    w2.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root2 = w2.document.getElementById("cpl-pathways-root");
    pickRecord(w2, root2, checkedFile.title);
    await settle();
    const note2 = root2.querySelector(".cplpy > .cplpy-note");
    check("(d) signed in, the note says the table failed and names the build", !!note2 && /table could not be read \(program_requirement_records answered 503\)/.test(note2.textContent)
      && /pilot file, display build/.test(note2.textContent), note2 && note2.textContent);
    pickRecord(w2, root2, "Table Program One");
    await settle();
    check("(d) signed in, and with no copy, the page says which read failed", /record could not be read just now \(program_requirement_records answered 503\)/.test(onScreen(root2).main) && tried(root2), onScreen(root2));
    w2.close();
  }

  // ── (e) a failed list read ──
  {
    const f = tableStub({ indexFail: true });
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root = w.document.getElementById("cpl-pathways-root");
    const opts = recordTexts(w, root);
    check("(e) the file's programs stand in", opts.length === FILE.length, opts.length + " of " + FILE.length);
    const note = root.querySelector(".cplpw-rnote");
    check("(e) and the page says why", !!note && /pilot file for now: the table could not be read \(program_requirement_records answered 500\)/.test(note.textContent), note && note.textContent);
    check("(e) once", root.querySelectorAll(".cplpw-rnote").length === 1);
    // One view sets the note on the blue band and another on white (2026-12-28: white words read 1.01:1 on the second), so it brings its ground along.
    check("(e) \u2b50 the note names its own ground beside its color", /"\.cplpw-rnote \{ color: var\(--text-body\); background: var\(--surface-2\);/.test(SRC));
    // The note counts the pilot records shown for the picked college (#4391).
    const nCerritos = FILE.filter((p) => p.college === "Cerritos College").length;
    DRIVE.chooseCollege(w, root, "Cerritos College");
    const note2 = root.querySelector(".cplpw-rnote");
    check("(e) the note counts the pilot records shown for the college", !!note2 && nCerritos > 1
      && note2.textContent.indexOf("Showing the " + nCerritos + " pilot records for Cerritos College.") >= 0, note2 && note2.textContent);
    check("(e) and the college's card counts them, with no Reading line", !/Reading/.test((root.querySelector(".cplpw-card-n") || {}).textContent || "")
      && !/Reading Cerritos College's programs/.test(root.textContent), root.querySelector(".cplpw-card-n") && root.querySelector(".cplpw-card-n").textContent);
  }

  // ── (e) with no pilot file either, the page still says so ──
  {
    const f = tableStub({ indexFail: true });
    const dom = new JSDOM(`<body><div id="cpl-pathways-root"></div></body>`, { runScripts: "outside-only", url: "https://example.org/#cpl-pathways" });
    const w = dom.window;
    w.eval(DATA);
    w.Element.prototype.scrollIntoView = function () {};
    w.fetch = f;
    w.eval(SRC);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const note = w.document.querySelector(".cplpw-rnote");
    check("(e) no file and no table: the page says the records could not be read", !!note
      && /Catalog records could not be read just now \(program_requirement_records answered 500\)/.test(note.textContent), note && note.textContent);
  }

  // ── (f) a later pick wins over a slower earlier read ──
  {
    const hold = [];
    const T3 = Object.assign({}, T1, { control_number: "90003", program_title: "Table Program Three" });
    const f = tableStub({
      anonIndex: [T1, Object.assign({}, T2, { checked: true }), T3], hold,
      rowFor: (url) => (/90002/.test(url) ? [fullRow(Object.assign({}, T2, { checked: true }), checkedFile)] : [fullRow(T1, checkedFile)]),
    });
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root = w.document.getElementById("cpl-pathways-root");
    pickRecord(w, root, "Table Program One");
    pickRecord(w, root, "Table Program Two");
    check("(f) two reads in flight", hold.length === 2, hold.length);
    if (hold[1]) hold[1]();
    await settle();
    if (hold[0]) hold[0]();
    await settle();
    check("(f) the page shows the later pick", onScreen(root).title === "Table Program Two" && onScreen(root).cards > 0 && !/Table Program One/.test(root.textContent), onScreen(root));
    // the slower read was kept: its program opens at once, with nothing read again
    pickRecord(w, root, "Table Program One");
    await settle();
    check("(f) the program read too late opens at once, reading nothing", onScreen(root).title === "Table Program One" && onScreen(root).cards > 0 && hold.length === 2, [onScreen(root).title, hold.length]);
    // a record read in flight when the reader moves to a featured map never lands over it
    pickRecord(w, root, "Table Program Three");
    const pending = hold.length;
    check("(f) a third read in flight", pending === 3, pending);
    DRIVE.openPathway(w, root, "Cerritos College", "Field Ironworker Supervisor");
    if (hold[2]) hold[2]();
    await settle();
    check("(f) a featured map picked meanwhile stays on screen", !root.querySelector(".cplpy") && !!root.querySelector(".cplpw-hero, .cplpw-ladder"),
      root.textContent.slice(0, 120));
  }

  // ── (g) a reviewer signing in ──
  {
    const session = { current: null };
    const f = tableStub({ anonIndex: [T1], reviewerIndex: [T1, T2], rowFor: () => [fullRow(T1, checkedFile)] });
    const w = freshWindow(f, session);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root = w.document.getElementById("cpl-pathways-root");
    check("(g) signed out: one record listed", recordTexts(w, root).length === 1);
    pickRecord(w, root, "Table Program One");
    await settle();
    session.current = { email: "reviewer@example.org", access_token: "user-token" };
    const n = f.calls.length;
    w.dispatchEvent(new w.CustomEvent("cpl-session-changed"));
    await settle(10);
    check("(g) signing in re-reads the list as the reviewer", f.calls.slice(n).some((c) => c.reviewer && /program_requirement_records\?select=college,control_number,program_title/.test(c.url)));
    check("(g) the program shown stays", onScreen(root).title === "Table Program One" && onScreen(root).cards > 0, onScreen(root));
    check("(g) the record is read again under the new session", f.calls.slice(n).some((c) => /control_number=eq\.90001/.test(c.url) && c.reviewer));
    check("(g) and the Lists hold every record", recordTexts(w, root).length === 2);
  }

  // ── (h) the tab never waits on the table ──
  {
    const indexHold = [];
    const f = tableStub({ anonIndex: [T1], indexHold });
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    const root = w.document.getElementById("cpl-pathways-root");
    check("(h) the tab renders before the list answers", !!root.querySelector("select.cplpw-colsel"));
    check("(h) meanwhile no pilot record stands in for the table's list (#4391)", recordTexts(w, root).length === 0, recordTexts(w, root));
    // the reader opens a featured map before the list lands
    DRIVE.openPathway(w, root, "Cerritos College", "Field Ironworker Supervisor");
    await settle();
    indexHold.forEach((go) => go());
    await settle(10);
    check("(h) and the reader's pick stays once the list lands", !!root.querySelector(".cplpw-path") && /Field Ironworker Supervisor/.test(root.querySelector(".cplpw-path").textContent));
    check("(h) the list, once landed, replaces the file's", recordTexts(w, root).length === 1);
  }

  // ── (i) every program arrives, in pages (2026-10-13) ──
  // PostgREST answers at most 1,000 rows a request: the one-shot list stopped at record
  // 1,000 of 2,840. The read pages under that cap, over its order, to the short page.
  {
    const many = [];
    for (let i = 0; i < 1300; i++) many.push({ college: "Norco College", control_number: String(50000 + i), program_title: "Paged Program " + i, award: "Associate in Science", checked: true });
    const ranges = [];
    const f = function (url, init) {
      const h = (init && init.headers) || {};
      const json = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
      if (/program_source_registry/.test(url)) return json([]);
      if (/program_requirement_records/.test(url) && !/college=eq\./.test(url)) {
        ranges.push({ range: h.Range, unit: h["Range-Unit"], url });
        const m = /^(\d+)-(\d+)$/.exec(h.Range || "");
        const from = m ? +m[1] : 0, to = m ? Math.min(+m[2], from + 999) : 999;
        return json(many.slice(from, to + 1));
      }
      return json([]);
    };
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle(20);
    const root = w.document.getElementById("cpl-pathways-root");
    DRIVE.chooseCollege(w, root, "Norco College");
    const nAll = root.querySelector(".cplpw-card-n").textContent;
    check("(i) all 1,300 programs reach the List, past the 1,000-row cap", nAll === "1,300", nAll);
    const fi = root.querySelector("#cplpwl-find"); fi.value = "Paged Program 1299"; fi.dispatchEvent(new w.Event("input", { bubbles: true }));
    check("(i) the last one included", DRIVE.listTitles(root).includes("Paged Program 1299"), DRIVE.listTitles(root));
    check("(i) each page asks for a range under the cap, over the stable order", ranges.length >= 3 && ranges.every((r) => {
      const m = /^(\d+)-(\d+)$/.exec(r.range || ""); return r.unit === "items" && m && (+m[2] - +m[1] + 1) <= 1000 && /order=college,control_number/.test(r.url); }),
      ranges.map((r) => r.range));
  }

  // ── (j) the pages after the first are read side by side (S448) ──
  // One after another, 17,439 records took 35 round trips. A short list still costs one.
  {
    const many = [];
    for (let i = 0; i < 2600; i++) many.push({ college: "Norco College", control_number: String(60000 + i), program_title: "Wave Program " + i, award: "Associate in Science", checked: true });
    let open = 0, most = 0, indexReads = 0;
    const f = function (url, init) {
      const h = (init && init.headers) || {};
      if (/program_source_registry/.test(url)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
      if (/program_requirement_records/.test(url) && !/college=eq\./.test(url)) {
        indexReads++; open++; most = Math.max(most, open);
        const m = /^(\d+)-(\d+)$/.exec(h.Range || "");
        const from = m ? +m[1] : 0, to = m ? +m[2] : 999;
        return new Promise((res) => setTimeout(() => { open--; res({ ok: true, status: 200, json: () => Promise.resolve(many.slice(from, to + 1)) }); }, 5));
      }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
    };
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle(60);
    const root = w.document.getElementById("cpl-pathways-root");
    DRIVE.chooseCollege(w, root, "Norco College");
    const nAll = root.querySelector(".cplpw-card-n").textContent;
    const find = (q) => { const fi = root.querySelector("#cplpwl-find"); fi.value = q; fi.dispatchEvent(new w.Event("input", { bubbles: true })); return DRIVE.listTitles(root); };
    check("(j) all 2,600 programs arrive, the first and the last included", nAll === "2,600" && find("Wave Program 0").includes("Wave Program 0") && find("Wave Program 2599").includes("Wave Program 2599"), nAll);
    check("(j) the pages after the first are read side by side", most > 1, most);
    check("(j) and the read stops at the short page", indexReads <= 7, indexReads);
  }

  // ── (k) the counts are read by key, never past an offset (#3461 page finding 5, S678) ──
  // Chaffey's CPL Pathways, framed in the Commons, said the table could not be read: the index read display->counts
  // on OFFSET pages, each evaluating every row it skipped, and the deep pages ran past anon's 3-second statement
  // timeout (500). The stub answers 500 to any offset page that reads display, as the database did. The list must
  // still be the table's, and each program keeps its counts from reads bounded by its keys.
  {
    const colleges = ["Chaffey College", "Norco College", "Mt. San Antonio College, Walnut"];
    const many = [];
    colleges.forEach((c, ci) => { for (let i = 0; i < 700; i++) many.push({ college: c, control_number: String(70000 + ci * 1000 + i), program_title: c.split(" ")[0] + " Keyed Program " + i, award: "Associate in Science", checked: true }); });
    const counts = (r) => ({ courses: 10, here: Number(r.control_number) % 3, adopt: 1, consider: 0 });
    const seen = { offsetDisplay: 0, countReads: [] };
    function inRange(r, q) {
      // A tiny reading of the two filter shapes the page sends: college=eq + control_number gte/lte, or the or= triple.
      const p = new URLSearchParams(q);
      const unq = (v) => v.replace(/^"|"$/g, "").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      if (p.get("or")) {
        const m = /^\(and\(college\.eq\.("(?:[^"\\]|\\.)*"),control_number\.gte\.("[^"]*")\),and\(college\.gt\.("(?:[^"\\]|\\.)*"),college\.lt\.("(?:[^"\\]|\\.)*")\),and\(college\.eq\.("(?:[^"\\]|\\.)*"),control_number\.lte\.("[^"]*")\)\)$/.exec(p.get("or"));
        if (!m) return null;
        const c1 = unq(m[1]), n1 = unq(m[2]), c2 = unq(m[5]), n2 = unq(m[6]);
        return (r.college === c1 && r.control_number >= n1) || (r.college > c1 && r.college < c2) || (r.college === c2 && r.control_number <= n2);
      }
      const ns = p.getAll("control_number");
      const lo = (ns.find((x) => /^gte\./.test(x)) || "").slice(4), hi = (ns.find((x) => /^lte\./.test(x)) || "").slice(4);
      return r.college === (p.get("college") || "").slice(3) && r.control_number >= lo && r.control_number <= hi;
    }
    const f = function (url, init) {
      const h = (init && init.headers) || {};
      const json = (body, st) => Promise.resolve({ ok: !st, status: st || 200, json: () => Promise.resolve(body) });
      if (/program_source_registry/.test(url)) return json([]);
      if (!/program_requirement_records/.test(url)) return json([]);
      const q = url.split("?")[1];
      const sel = new URLSearchParams(q).get("select") || "";
      const m = /^(\d+)-(\d+)$/.exec(h.Range || "");
      if (/display/.test(sel) && m && +m[1] > 0) { seen.offsetDisplay++; return json({ code: "57014", message: "canceling statement due to statement timeout" }, 500); }
      if (/counts:display->counts/.test(sel) && !/control_number=eq\./.test(url) && /control_number|or=/.test(url) && !/loaded_at/.test(sel)) {
        seen.countReads.push({ url, range: h.Range });
        return json(many.filter((r) => inRange(r, q)).map((r) => ({ college: r.college, control_number: r.control_number, counts: counts(r) })));
      }
      if (/college=eq\./.test(url)) return json([]);
      const from = m ? +m[1] : 0, to = m ? +m[2] : 999;
      return json(many.slice(from, to + 1));
    };
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle(80);
    const root = w.document.getElementById("cpl-pathways-root");
    const idx = w.CPL_PATHWAYS_TAB._roepTable ? w.CPL_PATHWAYS_TAB._roepTable.index : null;
    check("(k) the list is the table's, with no note that the table could not be read", !!idx && idx.length === 2100 && !root.querySelector(".cplpw-rnote"),
      idx ? idx.length : (root.querySelector(".cplpw-rnote") || {}).textContent);
    check("(k) no offset page reads display", seen.offsetDisplay === 0, seen.offsetDisplay);
    check("(k) the counts reads carry no offset and are bounded by keys, one across colleges by or=",
      seen.countReads.length >= 5 && seen.countReads.every((c) => !c.range) && seen.countReads.some((c) => /[?&]or=/.test(c.url)), seen.countReads.map((c) => c.url.slice(0, 160)));
    const withCounts = idx ? idx.filter((r) => r.counts && r.counts.courses === 10).length : 0;
    check("(k) every program keeps its counts, the comma-and-period college included", withCounts === 2100 &&
      idx.filter((r) => /Walnut/.test(r.college)).every((r) => r.counts && r.counts.here === Number(r.control_number) % 3), withCounts);
    DRIVE.chooseCollege(w, root, "Chaffey College");
    check("(k) Chaffey's List loads its programs", root.querySelector(".cplpw-card-n") && root.querySelector(".cplpw-card-n").textContent === "700",
      root.querySelector(".cplpw-card-n") && root.querySelector(".cplpw-card-n").textContent);
  }

  // ── (l) a slow table: the Reading line, never the pilot file's count (#4391) ──
  {
    const indexHold = [];
    const rows = [];
    for (let i = 0; i < 12; i++) rows.push({ college: "Cerritos College", control_number: String(80000 + i), program_title: "Cerritos Table Program " + i, award: "Associate in Science", checked: true });
    const f = tableStub({ anonIndex: rows, indexHold });
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle();
    const root = w.document.getElementById("cpl-pathways-root");
    check("(l) the list read is still waiting", indexHold.length >= 1, indexHold.length);
    DRIVE.chooseCollege(w, root, "Cerritos College");
    const pilot = FILE.filter((p) => p.college === "Cerritos College");
    const cardN = () => (root.querySelector(".cplpw-card-n") || {}).textContent;
    const cardS = () => (root.querySelector(".cplpw-card-s") || {}).textContent;
    const maps = DRIVE.listTitles(root);
    check("(l) before the table answers, the Pathways card does not read the pilot count", cardN() === "Reading" && cardN() !== String(pilot.length + maps.length), cardN());
    check("(l) the card says it is reading the college's programs", cardS() === "Reading Cerritos College's programs…", cardS());
    const lines = [...root.querySelectorAll("#cplpw-list .cplpw-nopath")].map((n) => n.textContent);
    check("(l) the List says so too", lines.indexOf("Reading Cerritos College's programs…") >= 0, lines);
    check("(l) no pilot record is listed", !pilot.some((p) => maps.indexOf(p.title) >= 0) && maps.length === 2, maps);
    check("(l) the college's course maps stay", maps.indexOf("Field Ironworker Supervisor") >= 0, maps);
    check("(l) the CPL here figure waits too", (root.querySelector('.cplpw-card[data-filter="here"] .cplpw-card-n') || {}).textContent === "Reading");
    check("(l) the Programs word says it is reading", [...root.querySelectorAll(".cplpw-lens button")].some((b) => b.textContent === "Programs (reading…)"));
    check("(l) no note says the table failed", !root.querySelector(".cplpw-rnote"));
    indexHold.forEach((go) => go());
    await settle(12);
    check("(l) after the table answers, the card shows the table's count", cardN() === String(rows.length + maps.length), cardN());
    check("(l) and the Reading line is gone", !/Reading Cerritos College's programs/.test(root.textContent));
    check("(l) the List holds the table's programs", DRIVE.listTitles(root).indexOf("Cerritos Table Program 11") >= 0, DRIVE.listTitles(root).length);
    // S816: the table's programs carry no counts row here; once the reads have finished the figure is a number,
    // the chip's, with the line that says so, never "Reading" for good.
    await settle(12);
    const hereL = (root.querySelector('.cplpw-card[data-filter="here"] .cplpw-card-n') || {}).textContent;
    check("(l) once the reads have finished, the CPL here figure is its chip's number, not Reading", hereL === String(chipN(root, "CPL here")) && hereL !== "Reading", [hereL, chipN(root, "CPL here")]);
    check("(l) and the card says how many programs are not counted yet", /^\d+ programs? not counted yet$/.test((root.querySelector('.cplpw-card[data-filter="here"] .cplpw-card-x') || {}).textContent || ""),
      (root.querySelector('.cplpw-card[data-filter="here"] .cplpw-card-x') || {}).textContent);
  }

  // ── (m) the list before its counts (#4391: the counts pages held the list about 12 seconds) ──
  {
    const idx = [
      { college: "Chaffey College", control_number: "91001", program_title: "Counted Program A", award: "Associate in Science", checked: true },
      { college: "Chaffey College", control_number: "91002", program_title: "Counted Program B", award: "Associate in Science", checked: true },
      { college: "Norco College", control_number: "91003", program_title: "Counted Program C", award: "Associate in Science", checked: true },
    ];
    const countsHold = [];
    const json = (body) => ({ ok: true, status: 200, json: () => Promise.resolve(body) });
    const f = function (url) {
      if (/program_source_registry/.test(url)) return Promise.resolve(json([]));
      if (!/program_requirement_records/.test(url)) return Promise.resolve(json([]));
      const sel = new URLSearchParams(url.split("?")[1]).get("select") || "";
      if (/counts:display->counts/.test(sel) && !/loaded_at/.test(sel)) {
        const body = idx.map((r) => ({ college: r.college, control_number: r.control_number, counts: { courses: 4, here: r.control_number === "91002" ? 0 : 2, adopt: 0, consider: 0 } }));
        return new Promise((res) => countsHold.push(() => res(json(body))));
      }
      if (/college=eq\./.test(url)) return Promise.resolve(json([]));
      return Promise.resolve(json(idx));
    };
    const w = freshWindow(f);
    w.CPL_PATHWAYS_TAB.activate();
    await settle(12);
    const root = w.document.getElementById("cpl-pathways-root");
    const here = () => (root.querySelector('.cplpw-card[data-filter="here"] .cplpw-card-n') || {}).textContent;
    const T = w.CPL_PATHWAYS_TAB._roepTable;
    check("(m) the counts are still being read", countsHold.length >= 1, countsHold.length);
    check("(m) the list is in before its counts", !!T.index && T.index.length === 3 && !T.index.some((r) => r.counts), T.index && T.index.length);
    check("(m) the Pathways card counts the table's list", (root.querySelector(".cplpw-card-n") || {}).textContent === "3", (root.querySelector(".cplpw-card-n") || {}).textContent);
    check("(m) the CPL here figure says Reading until the counts land", here() === "Reading", here());
    countsHold.forEach((go) => go());
    await settle(12);
    check("(m) the counts fill the figure when they land", here() === "2", here());
    check("(m) the card and the List's chip show the same number", chipN(root, "CPL here") === 2 && here() === String(chipN(root, "CPL here")), chipN(root, "CPL here"));
    check("(m) every program is counted, so no card carries a not-counted line", !root.querySelector(".cplpw-card-x"));
  }

  // ── (m2) a program with no counts row never holds a card on "Reading" (Sam, 2026-12-15: the statewide cards said
  //    "Reading" forever beside chips that held real totals). Statewide never reads a college's own records, so the
  //    figure resolves when the counts read finishes, and a line says how many programs have no counts yet. ──
  const json = (body) => ({ ok: true, status: 200, json: () => Promise.resolve(body) });
  const cardFig = (root, f) => (root.querySelector('.cplpw-card[data-filter="' + f + '"] .cplpw-card-n') || {}).textContent;
  const cardLine = (root, f) => (root.querySelector('.cplpw-card[data-filter="' + f + '"] .cplpw-card-x') || {}).textContent;
  const THREE = ["here", "adopt", "consider"];
  // counts(r): the counts object for a row, null for a row whose counts are null, undefined for no row at all.
  function countsStub(idx, counts, o) {
    const hold = (o && o.hold) || null;
    let n = 0;
    const f = function (url, init) {
      if (/program_source_registry/.test(url)) return Promise.resolve(json([]));
      if (!/program_requirement_records/.test(url)) return Promise.resolve(json([]));
      const sel = new URLSearchParams(url.split("?")[1]).get("select") || "";
      if (/counts:display->counts/.test(sel) && !/loaded_at/.test(sel)) {
        const page = n++;
        if (o && o.fail && o.fail(page)) return Promise.reject(new Error("boom"));
        const body = idx.filter((r) => !(o && o.only) || o.only(r, page)).filter((r) => counts(r) !== undefined)
          .map((r) => ({ college: r.college, control_number: r.control_number, counts: counts(r) }));
        return hold ? new Promise((res) => hold.push(() => res(json(body)))) : Promise.resolve(json(body));
      }
      if (/college=eq\./.test(url)) return Promise.resolve(json([]));
      // The list, a page at a time by its Range, as the table answers it.
      const m = /^(\d+)-(\d+)$/.exec((init && init.headers && init.headers.Range) || "");
      return Promise.resolve(json(m ? idx.slice(+m[1], +m[2] + 1) : idx));
    };
    f.pages = () => n;
    return f;
  }
  const prog = (college, n, title) => ({ college, control_number: String(n), program_title: title, award: "Associate in Science", checked: true });
  {
    const idx = [prog("Chaffey College", 92001, "Has CPL"), prog("Chaffey College", 92002, "Has none"), prog("Chaffey College", 92003, "No counts row"),
      prog("Norco College", 92004, "Null counts"), prog("Norco College", 92005, "Has CPL too")];
    const counts = (r) => r.control_number === "92003" ? undefined : r.control_number === "92004" ? null
      : { courses: 4, here: r.control_number === "92002" ? 0 : 2, adopt: r.control_number === "92001" ? 1 : 0, consider: 0 };
    const hold = [];
    const w = freshWindow(countsStub(idx, counts, { hold }));
    w.CPL_PATHWAYS_TAB.activate();
    await settle(12);
    const root = w.document.getElementById("cpl-pathways-root");
    const T = w.CPL_PATHWAYS_TAB._roepTable;
    check("(m2) statewide, while the counts are in flight, the three cards say Reading", hold.length >= 1 && T.counted === false && THREE.every((f) => cardFig(root, f) === "Reading"), THREE.map((f) => cardFig(root, f)));
    check("(m2) and no card carries a not-counted line yet", !root.querySelector(".cplpw-card-x"));
    hold.forEach((go) => go());
    await settle(12);
    check("(m2) the read finished and did not fail", T.counted === true && T.countsFailed === false, [T.counted, T.countsFailed]);
    check("(m2) ⭐ statewide, two programs without counts no longer hold the cards on Reading", THREE.every((f) => cardFig(root, f) !== "Reading" && cardFig(root, f) !== "TBA"), THREE.map((f) => cardFig(root, f)));
    check("(m2) ⭐ each card shows its chip's number", cardFig(root, "here") === "2" && chipN(root, "CPL here") === 2 && cardFig(root, "adopt") === "1" && chipN(root, "Could adopt") === 1
      && cardFig(root, "consider") === "0" && chipN(root, "For consideration") === 0, THREE.map((f) => cardFig(root, f)));
    check("(m2) ⭐ each of the three cards says how many programs are not counted yet", THREE.every((f) => cardLine(root, f) === "2 programs not counted yet"), THREE.map((f) => cardLine(root, f)));
    check("(m2) the Pathways and Credentials cards carry no such line", !root.querySelector('.cplpw-card[data-filter=""] .cplpw-card-x') && !root.querySelector('.cplpw-card[data-filter="creds"] .cplpw-card-x'));
    // One college: its own records answer empty here, so its figures come from the same counts.
    DRIVE.chooseCollege(w, root, "Chaffey College");
    await settle(12);
    check("(m2) ⭐ one college: the card shows the number, equal to its chip, and the line counts that college's programs",
      cardFig(root, "here") === "1" && chipN(root, "CPL here") === 1 && cardLine(root, "here") === "1 program not counted yet", [cardFig(root, "here"), chipN(root, "CPL here"), cardLine(root, "here")]);
  }
  // One college while the counts are in flight: Reading, then the number.
  {
    const idx = [prog("Chaffey College", 93001, "Has CPL"), prog("Chaffey College", 93002, "No counts row")];
    const hold = [];
    const w = freshWindow(countsStub(idx, (r) => r.control_number === "93002" ? undefined : { courses: 3, here: 1, adopt: 0, consider: 2 }, { hold }));
    w.CPL_PATHWAYS_TAB.activate();
    await settle(12);
    const root = w.document.getElementById("cpl-pathways-root");
    DRIVE.chooseCollege(w, root, "Chaffey College");
    await settle(12);
    check("(m2) one college, counts in flight: Reading", cardFig(root, "here") === "Reading" && !root.querySelector(".cplpw-card-x"), cardFig(root, "here"));
    hold.forEach((go) => go());
    await settle(12);
    check("(m2) one college, counts landed: the number, its chip and the line", cardFig(root, "here") === "1" && chipN(root, "CPL here") === 1 && cardFig(root, "consider") === "1"
      && cardLine(root, "here") === "1 program not counted yet", [cardFig(root, "here"), cardFig(root, "consider"), cardLine(root, "here")]);
  }
  // The counts read itself failed: TBA, never Reading forever and never a zero.
  {
    const idx = [prog("Chaffey College", 94001, "A"), prog("Norco College", 94002, "B")];
    const w = freshWindow(countsStub(idx, () => ({ courses: 1, here: 1, adopt: 0, consider: 0 }), { fail: () => true }));
    w.CPL_PATHWAYS_TAB.activate();
    await settle(12);
    const root = w.document.getElementById("cpl-pathways-root");
    const T = w.CPL_PATHWAYS_TAB._roepTable;
    check("(m2) a failed counts read is finished and marked failed", T.counted === true && T.countsFailed === true, [T.counted, T.countsFailed]);
    check("(m2) ⭐ a failed counts read shows TBA on the three cards, with no not-counted line", THREE.every((f) => cardFig(root, f) === "TBA") && !root.querySelector(".cplpw-card-x"), THREE.map((f) => cardFig(root, f)));
    check("(m2) the Pathways card still counts the list", cardFig(root, "") === "2", cardFig(root, ""));
  }
  // One counts page of two fails: the read did not fail, so the number shows and the line counts that page's programs.
  {
    const idx = [];
    for (let i = 0; i < 520; i++) idx.push(prog(i < 260 ? "Chaffey College" : "Norco College", 95000 + i, "Paged Program " + i));
    const first = {}; idx.slice(0, 500).forEach((r) => { first[r.control_number] = true; });
    const stub = countsStub(idx, () => ({ courses: 2, here: 1, adopt: 0, consider: 0 }), { fail: (page) => page === 1, only: (r) => first[r.control_number] });
    const w = freshWindow(stub);
    w.CPL_PATHWAYS_TAB.activate();
    await settle(40);
    const root = w.document.getElementById("cpl-pathways-root");
    const T = w.CPL_PATHWAYS_TAB._roepTable;
    check("(m2) two counts pages were read and one failed, which is not a failed read", stub.pages() === 2 && T.counted === true && T.countsFailed === false, [stub.pages(), T.counted, T.countsFailed]);
    check("(m2) ⭐ the card shows the programs counted, equal to its chip, and the line names the rest",
      cardFig(root, "here") === "500" && chipN(root, "CPL here") === 500 && cardLine(root, "here") === "20 programs not counted yet", [cardFig(root, "here"), chipN(root, "CPL here"), cardLine(root, "here")]);
  }

  let failed = 0;
  for (const [name, ok, why] of results) {
    if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
  }
  console.log((results.length - failed) + "/" + results.length + " CPL Pathways table-read checks passed");
  if (failed) process.exit(1);
})();
