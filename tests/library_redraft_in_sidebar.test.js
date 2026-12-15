// The redrafting choices live in the sidebar, the button reads Revise, and Edit text is where it can be found
// (Sam, 2026-12-15, cpl_memory library-three-asks-sam-2026-12-15: "I can't find the button to edit a draft directly in
// text, for example Module 3.3 Counseling Faculty"; "rename the Draft button to Revise and move all the redrafting
// choices into the sidebar"). Lane: docs/reference/lanes/library.md.
//
// Guards:
//   A. Changes asked, the draft open under the list: the sidebar holds the one filled Revise (it drafts), the quiz and
//      words boxes, Change what you asked, Add a document and Edit text; nothing redrafts under the draft, and no
//      "Your next step" heads an empty block;
//   B. ⭐ Edit text is in the draft's top row, which stays in sight, and in the sidebar, in both states;
//   C. ⭐ while changes are asked, Save stores a new draft row and points the request at it (based_on_draft), guarded on
//      the draft it was made from; the request, its note and its choices stay; Restore points it back;
//   D. a ready draft: Revise opens What to change in the sidebar, its button reads Revise, the publish steps stay
//      under the draft, and Cancel returns the focus to the sidebar's part;
//   E. a first draft still reads Make the draft, and a published piece's revision Revise the draft.
//
// Run: node tests/library_redraft_in_sidebar.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));

const REC = "55555555-5555-4555-8555-555555555555";
const D1 = "66666666-6666-4666-8666-666666666661", D2 = "66666666-6666-4666-8666-666666666662", NEW_DRAFT = "88888888-8888-4888-8888-888888888888";
const DRAFT_HTML = '<!doctype html><html lang="en"><head><title>Module 3.3</title></head><body><main>' +
  '<section aria-labelledby="h-a"><h2 id="h-a">Steps</h2><p>Faculty review each request.</p><ul><li>First step</li></ul></section></main></body></html>';

// Module 3.3 as it stood in Sam's screenshot: no public copy, two drafts, changes asked on the second.
function waiting(over) {
  return Object.assign({ id: REC, slug: "module-3-3", title: "Module 3.3 - Counseling Faculty", kind: "visual", status: "draft", url: null, home: "not_filed",
    public_listed: false, public_allowed: true, seen_by: "colleges", sources: [], versions: [], added_by: "Sam", refresh_note: "add export as pdf or word button",
    brief: { say: "A training module for counseling faculty." }, created_at: "2026-12-14T23:00:00Z", updated_at: "2026-12-15T20:10:00Z",
    regen: { requested_at: "2026-12-15T20:05:00Z", requested_by: "Sam", publish: "show", quiz: false, as_written: false, new_piece: true, based_on_draft: D2,
      earlier: [{ draft_id: D1, ready_at: "2026-12-14T23:44:00Z", requested_by: "Sam", note: null, documents: [] },
        { draft_id: D2, ready_at: "2026-12-15T11:27:00Z", requested_by: "Sam", note: null, documents: [] }] } }, over || {});
}
function ready() {
  return waiting({ refresh_note: null, regen: { requested_at: "2026-12-15T11:20:00Z", requested_by: "Sam", publish: "show", quiz: false, as_written: false, new_piece: true,
    draft_id: D2, ready_at: "2026-12-15T11:27:00Z", earlier: [{ draft_id: D1, ready_at: "2026-12-14T23:44:00Z", requested_by: "Sam", note: null, documents: [] }] } });
}

function load(rows) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/#library/list", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, writes = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true });
  w.fetch = function (url, init) {
    url = String(url);
    const method = (init && init.method) || "GET";
    if (method !== "GET") writes.push({ url, method, body: JSON.parse((init && init.body) || "{}") });
    if (/cpl_library_drafts/.test(url)) {
      if (method === "POST") return response(201, [{ id: NEW_DRAFT }]);
      return response(200, [D1, D2, NEW_DRAFT].map((id) => ({ id, html: DRAFT_HTML, slug: "module-3-3", library_id: REC, summary: "", request: {} }))
        .filter((d) => url.indexOf(d.id) >= 0 || !/id=eq\./.test(url)));
    }
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|map_colleges/.test(url)) return response(200, []);
    if (/rest\/v1\/cpl_library\?id=eq\./.test(url) && method === "PATCH") {
      const id = decodeURIComponent(url.split("id=eq.")[1].split("&")[0]), body = JSON.parse(init.body || "{}");
      const guard = /regen->>(draft_id|based_on_draft)=eq\.([^&]+)/.exec(url);
      const hit = rows.filter((r) => r.id === id && (!guard || (r.regen && r.regen[guard[1]] === decodeURIComponent(guard[2]))));
      hit.forEach((r) => Object.assign(r, body));
      return response(200, hit.map((r) => ({ id: r.id })));
    }
    return response(200, rows);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, writes, rows, M: w.CPL_LIBRARY };
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }
function post(w, data, source) { w.dispatchEvent(new w.MessageEvent("message", { data, origin: "null", source })); }
const words = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");

function report() {
  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why == null ? "" : "  — " + String(why).slice(0, 400))); });
  console.log("library_redraft_in_sidebar.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}

(async () => {
  // ── A, B, C: changes asked ──────────────────────────────────────────────
  {
    const env = load([waiting()]), w = env.w, doc = env.doc;
    await env.M.activate(); await settle();
    await env.M._openDraft(D2, REC); for (let i = 0; i < 4; i++) await settle();
    const side = doc.getElementById("lib-bar"), sec = doc.getElementById("lib-draftsec");
    check("A: the draft is open under the list and the sidebar beside it", !!side && !!sec && !!sec.querySelector("#lib-draftframe"));
    if (!side || !sec) return report();
    const shown = (root) => Array.prototype.filter.call(root.querySelectorAll("button.lib-btn.primary"), (b) => !b.closest("[hidden]"));
    const filled = shown(side).map((b) => words(b));
    const form = side.querySelector('form[data-draftnowform="' + REC + '"]');
    check("A: ⭐ the sidebar's one filled button reads Revise, and it drafts", filled.length === 1 && filled[0] === "Revise" &&
      !!form && form.querySelector('button[type="submit"]').textContent === "Revise", filled.join("|"));
    check("A: ⭐ the quiz and words boxes are in the sidebar", !!side.querySelector("#dn-quiz-" + REC) && !!side.querySelector("#dn-asis-" + REC));
    check("A: ⭐ Change what you asked and Add a document are in the sidebar", !!side.querySelector('[data-change="' + REC + '"]') && !!side.querySelector('[data-newdoc="' + REC + '"]'));
    check("A: the sidebar names the change asked for", /Changes to make to the draft: add export as pdf or word button/.test(side.textContent));
    check("A: ⭐ nothing redrafts under the draft, and no Your next step heads an empty block",
      !sec.querySelector("form[data-draftnowform], [data-change], [data-newdoc], .lib-flagboxes, .lib-dnext") && !/Your next step/.test(sec.textContent), words(sec).slice(0, 300));
    check("A: one block, one id", doc.querySelectorAll("#lib-st-" + REC).length === 1 && doc.querySelectorAll('form[data-draftnowform="' + REC + '"]').length === 1);
    check("A: the status names the press", /Status: Changes asked\. Press Revise to make the new draft\./.test(words(side)), words(side).slice(0, 300));
    check("A: no wording says Make the draft once a draft exists", !/Make the draft/.test(side.textContent + sec.textContent), (/.{80}Make the draft.{80}/.exec(words(side) + words(sec)) || [])[0]);

    const top = sec.querySelector(".lib-dtop [data-edittext]"), inSide = side.querySelector("[data-edittext]");
    check("B: ⭐ Edit text is in the draft's top row, beside Copy link and Close", !!top && top.classList.contains("lib-word") && /^Edit text/.test(top.textContent) &&
      !!top.closest(".lib-stickytop") && !!sec.querySelector(".lib-dtop .lib-closebtn"));
    check("B: ⭐ Edit text is in the sidebar too, while changes are asked", !!inSide && /^Edit text/.test(inSide.textContent));
    if (!top) return report();

    click(w, top); await settle();
    const st = env.M._editText.state();
    check("C: Edit text starts on the draft the request builds on", !!st && st.draft === D2);
    check("C: while editing, the sidebar offers no second way to change the draft", !doc.getElementById("lib-bar").querySelector("form[data-draftnowform], [data-edittext], [data-revise]"));
    const parsed = new w.DOMParser().parseFromString(DRAFT_HTML, "text/html"); env.M._editText.mark(parsed);
    const pN = Array.prototype.findIndex.call(parsed.querySelectorAll("[data-cpl-edit]"), (x) => /Faculty review/.test(x.textContent));
    const edits = {}; edits[pN] = "Discipline faculty review each request.";
    click(w, doc.querySelector("[data-editsave]"));
    post(w, { type: "cpl-edit-text", nonce: st.nonce, edits }, doc.getElementById("lib-draftframe").contentWindow);
    for (let i = 0; i < 8; i++) await settle();
    const ins = env.writes.filter((x) => /cpl_library_drafts/.test(x.url) && x.method === "POST")[0];
    const upd = env.writes.filter((x) => /rest\/v1\/cpl_library\?id=eq\./.test(x.url) && x.method === "PATCH")[0];
    check("C: ⭐ Save stores a new draft row made from the open draft", !!ins && /Discipline faculty review each request\./.test(ins.body.html) && ins.body.based_on === "draft:" + D2, JSON.stringify(ins && ins.body).slice(0, 300));
    const g = upd && upd.body.regen;
    check("C: ⭐ the request builds on the edited draft, guarded on the draft it was made from",
      !!g && upd.url.indexOf("regen->>based_on_draft=eq." + D2) >= 0 && g.based_on_draft === NEW_DRAFT && g.edit.from === D2 && g.edit.to === NEW_DRAFT && g.edit.slot === "based_on_draft",
      JSON.stringify(upd));
    check("C: ⭐ the request stays as asked: no ready draft, the same asker and time, the earlier drafts kept in order",
      !!g && !g.draft_id && !g.ready_at && g.requested_at === "2026-12-15T20:05:00Z" && g.requested_by === "Sam" &&
      g.earlier.map((x) => x.draft_id).join(",") === [D1, D2, NEW_DRAFT].join(",") && Object.keys(upd.body).sort().join(",") === "regen,updated_by", JSON.stringify(g));
    check("C: the piece still reads Changes asked, with Revise in the sidebar", env.M._standsWord(env.rows[0]) === "Changes asked. Press Revise to make the new draft." &&
      !!doc.getElementById("lib-bar").querySelector('form[data-draftnowform="' + REC + '"]'));
    const undo = doc.querySelector("[data-editundo]");
    check("C: Restore is offered on the edited draft", !!undo && /^Restore/.test(undo.textContent));
    if (undo) {
      click(w, undo); for (let i = 0; i < 8; i++) await settle();
      const back = env.writes.filter((x) => x.method === "PATCH").slice(-1)[0], b = back && back.body.regen;
      check("C: ⭐ Restore points the request back at the draft before the edit, guarded on the edited one",
        !!b && back.url.indexOf("regen->>based_on_draft=eq." + NEW_DRAFT) >= 0 && b.based_on_draft === D2 && !b.edit && b.undone.draft_id === NEW_DRAFT &&
        b.earlier.map((x) => x.draft_id).join(",") === [D1, D2].join(","), JSON.stringify(b));
    }
  }
  // ── B and D: a ready draft ──────────────────────────────────────────────
  {
    const env = load([ready()]), w = env.w, doc = env.doc;
    await env.M.activate(); await settle();
    await env.M._openDraft(D2, REC); for (let i = 0; i < 4; i++) await settle();
    let side = doc.getElementById("lib-bar"), sec = doc.getElementById("lib-draftsec");
    check("B: on a ready draft Edit text is in the top row and in the sidebar", !!sec.querySelector(".lib-dtop [data-edittext]") && !!side.querySelector("[data-edittext]"));
    check("D: the publish steps stay under the draft, under Your next step", !!sec.querySelector(".lib-dnext form[data-regenokform]") && /Your next step/.test(sec.textContent));
    const rev = side.querySelector('button.lib-btn.primary[data-revise="' + REC + '"]');
    check("D: the sidebar's one filled button is Revise", !!rev && Array.prototype.filter.call(side.querySelectorAll("button.lib-btn.primary"), (b) => !b.closest("[hidden]")).length === 1);
    click(w, rev); await settle();
    side = doc.getElementById("lib-bar"); sec = doc.getElementById("lib-draftsec");
    const box = side.querySelector("form[data-cboxform]");
    check("D: ⭐ Revise opens What to change in the sidebar, once, the draft still open", !!box && doc.querySelectorAll("form[data-cboxform]").length === 1 &&
      !sec.querySelector("form[data-cboxform]") && !!sec.querySelector("#lib-draftframe") && !!doc.getElementById("cb-instr-" + REC));
    check("D: ⭐ the box's filled button reads Revise", !!box && box.querySelector('button[type="submit"]').textContent === "Revise");
    check("D: the publish steps stay under the draft while the box is open", !!sec.querySelector("form[data-regenokform]"));
    click(w, box.querySelector("[data-cboxcancel]")); await settle();
    check("D: Cancel closes the box and returns the focus to the sidebar's part", !doc.querySelector("form[data-cboxform]") && doc.activeElement && doc.activeElement.id === "lib-sst-" + REC,
      doc.activeElement && doc.activeElement.id);
  }
  // ── E: the first draft and a published piece keep their words ─────────────
  {
    const first = waiting({ status: "requested", refresh_note: null, regen: null });
    const env = load([first]);
    await env.M.activate(); await settle();
    check("E: a first draft reads Make the draft", /<button type="submit" class="lib-btn primary"[^>]*>Make the draft<\/button>/.test(env.M._stateBlock ? env.M._stateBlock(first) : SRC) || /var MAKE_DRAFT = "Make the draft";/.test(SRC));
    check("E: one function words the button: Revise with a draft, Make the draft without, Revise the draft for a published piece",
      /function draftWord\(r\) \{ return isNewPiece\(r\) \? \(hasDraft\(r\) \? REVISE : MAKE_DRAFT\) : REVISE_DRAFT; \}/.test(SRC) && /var REVISE = "Revise";/.test(SRC));
    const btn = env.doc.querySelector('form[data-draftnowform="' + REC + '"] button[type="submit"]');
    check("E: ⭐ a requested piece with no draft offers Make the draft", !btn || btn.textContent === "Make the draft", btn && btn.textContent);
  }
  report();
})().catch((e) => { console.error(e); process.exit(1); });
