// A piece whose drafts the Library holds stays a new piece whatever its status reads (Sam, in session, 2026-12-15).
//
// Sam pressed Revise on Module 3.3 - Counseling Faculty and "it did not start the draft process but directed me to a
// claude session". The record's history showed why: at 13:08Z its Status box was saved as Draft. The page (isNewPiece
// in library.js) and the function (isNew in library-revise-draft/index.ts) both called a piece new only while its
// status read Requested, so the piece fell to the road for a published page, which needs a public copy it never had.
//
// Guards:
//   A. the rule: isNewPiece() in page_url.mjs (the function's) and in library.js (the page's) give one answer on the
//      same cases, Module 3.3's record among them;
//   B. the function asks that one question, and reads the fields it needs;
//   C. the card of a record shaped like Module 3.3's (status draft, no public copy, changes asked on top of Draft 2):
//      Make the draft, no File it, no Not filed, and no wording that names a session or a scheduled run; the press
//      goes to the function as a part-at-a-time draft;
//   D. the press Sam made: Ask for changes on that piece's ready draft opens the box, says Claude drafts it, saves
//      the request on top of the draft and starts the draft at once.
//
// Run: node tests/library_new_piece_by_drafts.test.js
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SRC = fs.readFileSync("library.js", "utf8");
const FN = fs.readFileSync("chatbox/supabase/functions/library-revise-draft/index.ts", "utf8");
const CFG = JSON.parse(fs.readFileSync("kb/reference/library_replace_config.json", "utf8"));
const PAGES = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const ID = "d27dcd1b-c963-4967-86c9-62efa79b15a9";
const D1 = "a209f72e-aac0-445d-87fe-47994ef69c6f", D2 = "e3e8a3b6-8c21-4080-9d67-44b1a7a69351";
const SESSION = /session|scheduled run|Other ways to make it/i;

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));

// Module 3.3 as the live record read on 2026-12-15 (13:32Z): status draft, no url, changes asked on top of Draft 2.
function module33(over) {
  return Object.assign({ id: ID, slug: "module-3-3-counseling-faculty-mxnwzwic", title: "Module 3.3 - Counseling Faculty",
    kind: "visual", status: "draft", url: null, home: "not_filed", version: null, versions: [], sources: [],
    public_listed: false, public_allowed: true, seen_by: "team", made_on: "2026-12-14", updated_at: "2026-12-15T13:13:45Z",
    brief: { say: "A training module for counseling faculty on credit for prior learning.", requested_by: "Sam", requested_on: "2026-12-14" },
    refresh_note: "add export as pdf or word button",
    regen: { quiz: false, as_written: false, publish: "show", requested_at: "2026-12-15T13:13:45.127Z", requested_by: "Sam", based_on_draft: D2,
      earlier: [{ note: null, draft_id: D1, ready_at: "2026-12-14T23:44:00.376Z", documents: [], draft_url: null, requested_by: "Sam" },
        { note: null, draft_id: D2, ready_at: "2026-12-15T11:27:20.798Z", documents: ["Module 3.3 - Counseling Faculty"], draft_url: null, requested_by: "Sam" }] } }, over || {});
}
// The same piece a few minutes earlier: Draft 2 ready on its card, the Status box already saved as Draft.
function module33Ready() {
  return module33({ refresh_note: null,
    regen: { quiz: false, as_written: false, publish: "show", new_piece: true, requested_at: "2026-12-15T11:20:00Z", requested_by: "Sam",
      ready_at: "2026-12-15T11:27:20.798Z", draft_id: D2, draft_url: null, drafted_by: "Sam", drafted_with: "library-revise-draft",
      earlier: [{ note: null, draft_id: D1, ready_at: "2026-12-14T23:44:00.376Z", documents: [], draft_url: null, requested_by: "Sam" }] } });
}

function load(rows, onFetch) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/#library/cards", runScripts: "dangerously" });
  const w = dom.window, calls = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.fetch = function (url, init) {
    calls.push({ url: String(url), init: init || {} });
    const o = onFetch && onFetch(String(url), init || {});
    if (o) return o;
    if (/library_replace_config\.json/.test(String(url))) return response(200, CFG);
    return response(200, rows);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, calls, M: w.CPL_LIBRARY, doc: w.document, root: w.document.getElementById("library-root") };
}

// The cases the page and the function must agree on: [what it is, the record, new?].
const CASES = [
  ["a Requested piece with no public copy", { status: "requested", url: null, regen: null }, true],
  ["a Requested piece that has a link", { status: "requested", url: "https://claude.ai/artifact/abc", regen: null }, false],
  ["Module 3.3: status Draft, no copy, changes asked on top of a draft the Library holds", module33(), true],
  ["the same piece with its draft ready on the card", module33Ready(), true],
  ["status Approved, no copy, earlier drafts held", { status: "approved", url: null, regen: { earlier: [{ draft_id: D1 }] } }, true],
  ["status Draft, no copy, and no draft anywhere", { status: "draft", url: null, regen: null }, false],
  ["status Draft, no copy, a request with no draft yet", { status: "draft", url: null, regen: { requested_at: "2026-12-15T10:00:00Z", requested_by: "Sam", publish: "show" } }, false],
  ["status Draft, no copy, an earlier draft kept only as a link", { status: "draft", url: null, regen: { earlier: [{ draft_id: null, draft_url: "https://claude.ai/artifact/x" }] } }, false],
  ["a published piece with a draft on its card", { status: "approved", url: PAGES + "some-piece/", regen: { draft_id: D2, ready_at: "2026-12-15T11:27:20Z", requested_at: "2026-12-15T11:20:00Z" } }, false],
  ["no record", null, false],
];

(async function () {
  // ── A. the rule ──────────────────────────────────────────────────────────
  const U = await import(path.resolve("chatbox/supabase/functions/library-revise-draft/page_url.mjs"));
  const badFn = CASES.filter(([, r, want]) => U.isNewPiece(r) !== want).map((c) => c[0]);
  check("A: ⭐ the function's isNewPiece calls Module 3.3 new, and every other case as listed", !badFn.length, JSON.stringify(badFn));
  {
    const m = load([]);
    const badUi = CASES.filter(([, r, want]) => m.M._isNewPiece(r) !== want).map((c) => c[0]);
    check("A: ⭐ library.js gives the same answer on every case", !badUi.length, JSON.stringify(badUi));
    check("A: a new piece with something to draft from drafts here; one with nothing does not",
      m.M._draftsHere(module33()) === true && m.M._draftsHere(module33({ brief: {}, refresh_note: null })) === false);
    check("A: canDraftHere still means a public copy to revise", m.M._canDraftHere(module33()) === false);
  }

  // ── B. the function ──────────────────────────────────────────────────────
  check("B: ⭐ the function asks isNewPiece(r), from page_url.mjs, and no longer reads the status itself",
    /import \{ isNewPiece \} from "\.\/page_url\.mjs";/.test(FN) && /const isNew = isNewPiece\(r\);/.test(FN) && !/r\.status === "requested"/.test(FN));
  check("B: its read of the record carries the three fields the rule needs",
    /cpl_library\?id=eq\.\$\{id\}&select=[^`]*\bstatus\b[^`]*\burl\b[^`]*\bregen\b/.test(FN));
  check("B: a new piece still drafts from the starter and never looks for a public copy",
    /if \(isNew\) return draftNew\(/.test(FN) && /const folder = isNew \? \(SLUG\.test\(r\.slug \|\| ""\) \? r\.slug : ""\) : pageFolderFor\(r\);/.test(FN));

  // ── C. Module 3.3's card ─────────────────────────────────────────────────
  {
    const r = module33();
    const sent = [];
    const m = load([r], function (url, init) {
      if (/library-revise-draft/.test(url)) { sent.push(JSON.parse(init.body)); return response(409, { error: "Stopped by the test." }); }
      return null;
    });
    await m.M.activate(); await settle();
    const st = m.root.querySelector("#lib-st-" + r.id);
    const btn = st && st.querySelector('[data-draftnowform="' + r.id + '"] button[type="submit"]');
    // Sam, 2026-12-15: "rename the Draft button to Revise". The piece holds a draft, so the button that drafts reads Revise.
    check("C: ⭐ Module 3.3's card offers Revise, a filled button that drafts", !!btn && btn.textContent === "Revise" && btn.classList.contains("primary"),
      st ? st.textContent.slice(0, 300) : "no state block");
    check("C: it names the change he asked for", !!st && /Changes to make to the draft: add export as pdf or word button/.test(st.textContent), st ? st.textContent.slice(0, 200) : "");
    check("C: ⭐ nothing in its state names a session or a scheduled run", !!st && !SESSION.test(st.textContent), st ? st.textContent : "");
    const card = m.root.querySelector("#lib-t-" + r.id);
    const cardEl = card && (card.closest("article") || card.parentNode);
    check("C: ⭐ the card offers no File it and no Not filed flag", !!cardEl && !cardEl.querySelector('[data-file="' + r.id + '"]') && !/Not filed/.test(cardEl.textContent),
      cardEl ? cardEl.textContent.slice(0, 300) : "no card");
    check("C: ⭐ its status names the press: Changes asked. Press Revise to make the new draft. (mock 2 note 6)", m.M._standsWord(r) === "Changes asked. Press Revise to make the new draft.", m.M._standsWord(r));
    check("C: the request line names no session either", !SESSION.test(m.M._regenWords(r)) && /Changes to the draft asked by Sam/.test(m.M._regenWords(r)), m.M._regenWords(r));
    const f = m.root.querySelector('[data-draftnowform="' + r.id + '"]');
    if (f) f.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    await settle(); await settle();
    check("C: ⭐ the press goes to the function as a part-at-a-time draft (its plan step)", sent.length >= 1 && sent[0].id === r.id && sent[0].step === "plan" && sent[0].by === "Sam",
      JSON.stringify(sent[0] || null));
  }

  // ── D. the press Sam made: Ask for changes on the ready draft ───────────────
  {
    const before = module33Ready();
    let row = before, patch = null;
    const sent = [];
    const m = load([row], function (url, init) {
      if (/library-revise-draft/.test(url)) { sent.push(JSON.parse(init.body)); return response(409, { error: "Stopped by the test." }); }
      if (/cpl_library\?id=eq\./.test(url) && init.method === "PATCH") { patch = JSON.parse(init.body); row = Object.assign({}, row, patch); return response(200, [row]); }
      if (/cpl_library\?/.test(url) && (!init.method || init.method === "GET")) return response(200, [row]);
      return null;
    });
    await m.M.activate(); await settle();
    const st = m.root.querySelector("#lib-st-" + ID);
    check("D: the ready draft reads Draft 2 is ready to review", !!st && /Draft 2 is ready to review/.test(st.textContent), st ? st.textContent.slice(0, 200) : "no state block");
    const ask = st && st.querySelector('[data-revise="' + ID + '"]');
    check("D: ⭐ it offers Ask for changes", !!ask && /Ask for changes/.test(ask.textContent));
    if (ask) {
      click(m.w, ask); await settle();
      const box = m.root.querySelector('form[data-cboxform="' + ID + '"]');
      check("D: ⭐ the box says Claude makes the next draft from the brief and does not edit the draft in hand (S819), and names no session",
        !!box && /Claude makes the next draft from the brief, the documents and what you ask; it does not edit the draft in hand\. It takes about a minute/.test(box.textContent) && !/on top of the draft/.test(box.textContent) && !SESSION.test(box.textContent), box ? box.textContent.slice(0, 400) : "no box");
      const ta = m.doc.getElementById("cb-instr-" + ID);
      if (ta) ta.value = "add export as pdf or word button";
      if (box) box.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
      for (let i = 0; i < 6 && !sent.length; i += 1) await settle();
      check("D: the request saves on top of Draft 2 and keeps both drafts",
        !!patch && patch.refresh_note === "add export as pdf or word button" && patch.regen && patch.regen.based_on_draft === D2 &&
        Array.isArray(patch.regen.earlier) && patch.regen.earlier.length === 2 && !("status" in patch), JSON.stringify(patch));
      check("D: ⭐ and the draft starts at once, on the page (the function's plan step), where it sent Sam to a session",
        sent.length >= 1 && sent[0].id === ID && sent[0].step === "plan", JSON.stringify(sent[0] || null));
      check("D: no message on the card names a session", !SESSION.test((m.root.querySelector("#lib-st-" + ID) || m.root).textContent),
        (m.root.querySelector("#lib-st-" + ID) || m.root).textContent.slice(0, 400));
    }
  }

  let pass = 0;
  results.forEach(([n, okk, why]) => { if (okk) pass += 1; console.log((okk ? "ok   " : "FAIL ") + n + (okk || !why ? "" : "  — " + why)); });
  console.log("\nlibrary_new_piece_by_drafts.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
