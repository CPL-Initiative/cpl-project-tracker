// The Team Library's team-only lock, the UI half (lane docs/reference/lanes/library.md, "Team-only lock"; the server
// half is #4762, kb/migrations/2026-12-14_s808_library_team_only_lock.sql).
//
// Guards:
//   A. Start asks "Can it go in the Public Library?" as a fieldset with a legend and two labeled radios, none ticked,
//      and refuses with a plain line until it is answered: nothing is saved;
//   B. the insert carries public_allowed (true or false) and updated_by, the person who pressed Start;
//   C. a record read before the migration applies (no public_allowed) reads Yes: no question at Start, nothing sent
//      that the table would refuse, and both publish buttons stay under a ready draft;
//   D. No hides both publish buttons under the draft (and Publish now, and the row's Publish) and says why in one line;
//      Ask for changes stays;
//   E. Yes to No and No to Yes each ask to confirm in the Details form before anything is written, and the PATCH
//      carries public_allowed and updated_by (the trigger stamps who and when from updated_by, COBIx note 1); the
//      Yes-to-No question says the piece leaves the Public Library and a published page stays until Delete (note 3);
//   F. the record keeps who and when: "Team only, set by <who>, <date time>";
//   G. a refused write shows the trigger's own words, never the JSON around them;
//   H. the publish run's docstring names the s808 migration file (COBIx note 2).
//
// Run: node tests/library_team_only_lock_ui.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SRC = fs.readFileSync("library.js", "utf8");

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
async function until(f, n) { for (let i = 0; i < (n || 100); i++) { if (f()) return true; await new Promise((r) => setTimeout(r, 5)); } return !!f(); }

const NEW_ID = "55555555-5555-5555-5555-555555555555";
const OLD_ID = "77777777-7777-7777-7777-777777777777";
const DRAFT = "66666666-6666-6666-6666-666666666666";
const DRAFT_HTML = '<!doctype html><html lang="en"><head><title>Module 4.1</title></head><body><main><h1>Module 4.1</h1></main></body></html>';

function readyRec(over) {
  return Object.assign({ id: NEW_ID, slug: "module-4-1", title: "Module 4.1 - Supporting CPL for Veterans",
    kind: "visual", status: "requested", url: null, home: "not_filed", public_listed: false, version: null, seen_by: "team",
    brief: { say: "A training module." }, refresh_note: null, sources: [{ title: "Notes", url: null, text: "Words." }], versions: [],
    added_by: "Sam", updated_by: "Sam", created_at: "2026-12-13T22:45:00Z", updated_at: "2026-12-13T22:49:00Z",
    regen: { requested_at: "2026-12-13T22:45:00Z", requested_by: "Sam", publish: "show", draft_id: DRAFT, ready_at: "2026-12-13T22:49:00Z", new_piece: true } }, over || {});
}
function oldRec(over) {
  return Object.assign({ id: OLD_ID, slug: "adult-ed", title: "Adult Education CPL Starting Points", kind: "visual", status: "approved",
    url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adult-ed/", home: "web", public_listed: true, version: "1",
    seen_by: "public", sources: [], versions: [], added_by: "Ashley", created_at: "2026-11-01T17:00:00Z", updated_at: "2026-11-02T18:00:00Z",
    public_topics: ["MAP platform"] }, over || {});
}

function load(rows, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/#library/cards", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, writes = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  if (opts.author !== false) w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true });
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    if (/functions\/v1\//.test(url)) return response(400, {});
    if (/cpl_library_drafts/.test(url)) return response(200, [{ html: DRAFT_HTML, slug: "module-4-1", library_id: NEW_ID }]);
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/my-cpl-story\/index\.html/.test(url)) return response(404, null);
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|map_colleges/.test(url)) return response(200, []);
    if (init.method && init.method !== "GET" && /\/rest\/v1\/cpl_library(\?|$)/.test(url)) {
      const body = JSON.parse(init.body || "{}");
      writes.push({ url: url, method: init.method, body: body });
      if (opts.refuse) return response(400, { code: "P0001", message: opts.refuse, details: null, hint: null });
      if (init.method === "PATCH") {
        const id = decodeURIComponent(url.split("id=eq.")[1].split("&")[0]);
        rows.forEach((r) => { if (r.id === id) Object.assign(r, body); });
        return response(200, []);
      }
      return response(201, [Object.assign({ id: "new" + writes.length }, body)]);
    }
    return response(200, rows);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, writes, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }
function pick(m, id) { const n = m.doc.getElementById(id); n.checked = true; n.dispatchEvent(new m.w.Event("change", { bubbles: true })); }
const inserts = (m) => m.writes.filter((x) => x.method === "POST" && /\/rest\/v1\/cpl_library$/.test(x.url));
const patches = (m) => m.writes.filter((x) => x.method === "PATCH");
function fillStart(m, title) {
  m.doc.getElementById("lc-instr").value = "A one-page explainer for the team.";
  m.doc.getElementById("ls-title").value = title;
}
const panelMsg = (m) => { const n = m.doc.getElementById("lc-msg"); return n ? n.textContent : ""; };
const buttonsUnder = (sec) => Array.prototype.map.call(sec.querySelectorAll("button"), (b) => b.textContent.replace(/\s+/g, " ").trim());

(async function () {
  // ── A, B: the question, asked in the new piece's sidebar above Make the draft (Sam, 2026-12-15, the sidebar mock).
  //    Start asks it only in its college fold, for the CPL Opportunity pair it makes itself. ──
  const newPiece = (id) => ({ id: id, slug: id, title: "Team explainer", kind: "visual", status: "requested", seen_by: "team", home: "not_filed", url: null,
    public_allowed: true, brief: { say: "A one-page explainer for the team.", requested_by: "Sam" }, sources: [], versions: [] });
  const submitDraft = (m, id) => m.doc.querySelector('[data-draftnowform="' + id + '"]').dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
  {
    const m = load([oldRec({ public_allowed: true }), newPiece("np1")]);
    await m.M.activate(); await settle();
    const atStart = m.doc.getElementById("lsp-q");
    check("A: the question at Start sits only in the college fold", !atStart || !!atStart.closest("#ls-more"));
    m.M._state.bar = { id: "np1", mode: "view" }; m.M.render();
    const fs0 = m.doc.getElementById("dn-pubq-np1");
    const radios = fs0 ? Array.prototype.slice.call(fs0.querySelectorAll('input[type="radio"][name="dn-pub-np1"]')) : [];
    check("A: ⭐ the sidebar asks the question as a fieldset whose legend is the question", !!fs0 && fs0.tagName === "FIELDSET" &&
      /Can it go in the Public Library\?/.test((fs0.querySelector("legend") || {}).textContent || ""));
    check("A: two radios, Yes and No, each with its own label", radios.length === 2 &&
      radios.every((r) => !!r.closest("label") && r.closest("label").textContent.trim().length > 1) &&
      /^Yes/.test(radios[0].closest("label").textContent.trim()) && /^No/.test(radios[1].closest("label").textContent.trim()));
    check("A: ⭐ nothing is ticked: it is a real choice", radios.length === 2 && radios.every((r) => !r.checked));
    submitDraft(m, "np1"); await settle();
    check("A: ⭐ Make the draft refuses until it is answered, and nothing is saved", patches(m).length === 0 && /Can it go in the Public Library\? with Yes or No/.test(m.root.textContent));
    check("A: the refusal moves focus to the question", m.doc.activeElement && m.doc.activeElement.id === "dn-pubyes-np1", m.doc.activeElement && m.doc.activeElement.id);
    pick(m, "dn-pubno-np1");
    m.M.render();
    check("A: the answer survives a repaint", m.doc.getElementById("dn-pubno-np1").checked && !m.doc.getElementById("dn-pubyes-np1").checked);
    submitDraft(m, "np1");
    await until(() => patches(m).length);
    const b = (patches(m)[0] || { body: {} }).body;
    check("B: ⭐ No: the record carries public_allowed false and updated_by, who pressed Make the draft",
      patches(m).length >= 1 && b.public_allowed === false && b.updated_by === "Sam", JSON.stringify({ p: b.public_allowed, u: b.updated_by }));
    check("B: the record says the question was answered", !!(b.brief && b.brief.public_answered), JSON.stringify(b.brief));
  }
  {
    const m = load([oldRec({ public_allowed: true }), newPiece("np2")]);
    await m.M.activate(); await settle();
    m.M._state.bar = { id: "np2", mode: "view" }; m.M.render();
    pick(m, "dn-pubyes-np2");
    submitDraft(m, "np2");
    await until(() => patches(m).length);
    const b = (patches(m)[0] || { body: {} }).body;
    check("B: ⭐ Yes: the record carries public_allowed true and updated_by", b.public_allowed === true && b.updated_by === "Sam", JSON.stringify(b).slice(0, 200));
  }

  // ── C: before the migration applies ──
  {
    const pre = readyRec();
    const m = load([pre, oldRec()]);
    await m.M.activate(); await settle();
    check("C: ⭐ no column yet: Start shows no question", !m.doc.getElementById("lsp-q"));
    fillStart(m, "Before the migration");
    click(m.w, m.doc.getElementById("lib-go"));
    await until(() => inserts(m).length);
    const b = (inserts(m)[0] || { body: {} }).body;
    check("C: ⭐ and sends no public_allowed the table would refuse, still with updated_by",
      inserts(m).length === 1 && !("public_allowed" in b) && b.updated_by === "Sam", JSON.stringify(Object.keys(b)));
    await m.M._openDraft(DRAFT, NEW_ID); await settle(); await settle();
    const sec = m.doc.getElementById("lib-draftsec"), acts = sec ? buttonsUnder(sec.querySelector(".lib-dnext") || sec) : [];
    check("C: ⭐ a record with no answer reads Yes: both publish buttons stay under its draft",
      acts.some((t) => t === "Publish to Internal Library") && acts.some((t) => /^Publish to Public Library/.test(t)), acts.join(" | "));
    check("C: and no team-only line", !m.root.querySelector(".lib-teamonly"));
  }

  // ── D: No hides both publish buttons ──
  {
    const m = load([readyRec({ public_allowed: false, public_allowed_by: "Ashley", public_allowed_at: "2026-12-14T17:05:00Z" }),
      oldRec({ public_allowed: false, public_listed: false })]);
    await m.M.activate(); await settle();
    await m.M._openDraft(DRAFT, NEW_ID); await settle(); await settle();
    const sec = m.doc.getElementById("lib-draftsec"), next = sec && sec.querySelector(".lib-dnext");
    const acts = next ? buttonsUnder(next) : [];
    check("D: ⭐ No: neither Publish to Internal Library nor Publish to Public Library under the draft",
      !!next && !acts.some((t) => /Publish to (Internal|Public) Library/.test(t)) && !next.querySelector("form[data-regenokform]"), acts.join(" | "));
    check("D: ⭐ one plain line says why", !!next && /Team only: this piece is not published to the Library's pages\./.test((next.querySelector(".lib-teamonly") || {}).textContent || ""));
    check("D: Ask for changes stays", acts.some((t) => /^Ask for changes/.test(t)), acts.join(" | "));
    check("D: the row of a team-only piece on its page offers no Publish", !m.root.querySelector('[data-barpub="' + OLD_ID + '"]'));
    const css = (m.doc.getElementById("lib-css") || {}).textContent || "";
    const rule = (css.match(/\.lib-teamonly\{[^}]*\}/) || [""])[0];
    check("D: its style uses tokens, never a raw hex", /var\(--/.test(rule) && !/#[0-9a-fA-F]{3,6}/.test(rule), rule);
  }

  // ── E, F: the Details form changes the answer, with a confirmation each way ──
  {
    const rows = [oldRec({ public_allowed: true, public_listed: true })];
    const m = load(rows);
    await m.M.activate(); await settle();
    click(m.w, m.root.querySelector('[data-baropen="' + OLD_ID + '"]')); await settle();
    const ask = m.root.querySelector('[data-lockask="' + OLD_ID + '"]');
    check("E: Details shows the answer and a word to change it", !!ask && /Change to No/.test(ask.textContent) &&
      /^Yes$/.test((m.doc.getElementById("le-lock-" + OLD_ID) || {}).textContent || ""));
    const row = ask && ask.closest(".lib-detrow");
    check("E: the row is named by the question", !!row && /Can it go in the Public Library\?/.test(row.querySelector("dt").textContent));
    click(m.w, ask); await settle();
    const q = m.root.querySelector(".lib-lockask");
    check("E: ⭐ Yes to No asks first: nothing is written yet", !!q && patches(m).length === 0);
    check("E: ⭐ the question says it stays team only, leaves the Public Library, and a published page stays until Delete",
      !!q && /team only/.test(q.textContent) && /comes off the Public Library/.test(q.textContent) && /stays at its address until you Delete/.test(q.textContent), q && q.textContent);
    check("E: focus moves to the confirming word", m.doc.activeElement && m.doc.activeElement.getAttribute("data-lockyes") === OLD_ID);
    click(m.w, m.root.querySelector('[data-lockno="' + OLD_ID + '"]')); await settle();
    check("E: Cancel writes nothing and closes the question", patches(m).length === 0 && !m.root.querySelector(".lib-lockask"));
    click(m.w, m.root.querySelector('[data-lockask="' + OLD_ID + '"]')); await settle();
    click(m.w, m.root.querySelector('[data-lockyes="' + OLD_ID + '"]'));
    await until(() => patches(m).length);
    const p1 = (patches(m)[0] || { body: {} }).body;
    check("E: ⭐ the confirmed change PATCHes public_allowed false with updated_by", patches(m).length === 1 &&
      p1.public_allowed === false && p1.updated_by === "Sam" && Object.keys(p1).length === 2, JSON.stringify(p1));
    // The server half unlists it and stamps who and when; the read after the write shows it.
    rows[0].public_listed = false; rows[0].public_allowed_by = "Sam"; rows[0].public_allowed_at = "2026-12-14T17:05:00Z";
    await settle(); await m.M.load(); await settle();
    const back = m.root.querySelector('[data-lockask="' + OLD_ID + '"]');
    check("E: the answer now reads No, team only, with Change to Yes", !!back && /Change to Yes/.test(back.textContent) &&
      /No, team only/.test((m.doc.getElementById("le-lock-" + OLD_ID) || {}).textContent || ""));
    const more = m.root.querySelector("details.lib-moredet");
    check("F: ⭐ the record keeps who and when under More Details: Team only, set by Sam, the date and time",
      !!more && /Team only, set by Sam, .*2026.*17:05 UTC/.test(more.textContent), more && more.textContent.slice(0, 400));
    click(m.w, back); await settle();
    const q2 = m.root.querySelector(".lib-lockask");
    check("E: ⭐ No to Yes asks to confirm too", !!q2 && /Allow this piece in the Public Library\?/.test(q2.textContent) && patches(m).length === 1);
    click(m.w, m.root.querySelector('[data-lockyes="' + OLD_ID + '"]'));
    await until(() => patches(m).length > 1);
    const p2 = (patches(m)[1] || { body: {} }).body;
    check("E: ⭐ and its PATCH carries public_allowed true with updated_by", p2.public_allowed === true && p2.updated_by === "Sam", JSON.stringify(p2));
  }
  {
    // No name stored and none typed: nothing is written, and the person is asked for a name.
    const m = load([oldRec({ public_allowed: true })], { author: false });
    await m.M.activate(); await settle();
    click(m.w, m.root.querySelector('[data-baropen="' + OLD_ID + '"]')); await settle();
    click(m.w, m.root.querySelector('[data-lockask="' + OLD_ID + '"]')); await settle();
    click(m.w, m.root.querySelector('[data-lockyes="' + OLD_ID + '"]')); await settle();
    check("E: with no name, nothing is written and the line asks for one", patches(m).length === 0 && /Add your name/.test(m.root.textContent));
  }
  {
    // A record with the column but no stamp: Yes, the answer every piece had before the question.
    const m = load([oldRec({ public_allowed: true })]);
    await m.M.activate(); await settle();
    click(m.w, m.root.querySelector('[data-baropen="' + OLD_ID + '"]')); await settle();
    const more = m.root.querySelector("details.lib-moredet");
    check("F: an existing piece reads Yes in its record", !!more && /Yes, it can go in the Public Library \(the answer every piece had/.test(more.textContent));
  }

  // ── G: the trigger's refusal, in its own words ──
  {
    const why = "cpl_library: this piece is team only (public_allowed is false), so it cannot be listed in the Public Library";
    const m = load([oldRec({ public_allowed: true })], { refuse: why });
    await m.M.activate(); await settle();
    click(m.w, m.root.querySelector('[data-baropen="' + OLD_ID + '"]')); await settle();
    click(m.w, m.root.querySelector('[data-lockask="' + OLD_ID + '"]')); await settle();
    click(m.w, m.root.querySelector('[data-lockyes="' + OLD_ID + '"]'));
    await until(() => m.root.querySelector(".lib-msg.err"));
    const err = m.root.querySelector(".lib-msg.err");
    check("G: ⭐ a refused write shows the trigger's words plainly, never its JSON", !!err && err.textContent.indexOf(why) >= 0 && !/[{}"]/.test(err.textContent), err && err.textContent);
  }

  // ── H: COBIx note 2 ──
  {
    const py = fs.readFileSync("scripts/library_publish.py", "utf8");
    check("H: the publish run's docstring names the s808 migration, the file that exists",
      /2026-12-14_s808_library_team_only_lock\.sql/.test(py) && !/s807_library_team_only_lock/.test(py) &&
      fs.existsSync("kb/migrations/2026-12-14_s808_library_team_only_lock.sql"));
  }

  let failed = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "ok   " : "FAIL ") + n + (ok || why === undefined ? "" : "  -- " + why)); if (!ok) failed++; });
  console.log("library_team_only_lock_ui.test.js: " + (results.length - failed) + "/" + results.length + " checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
