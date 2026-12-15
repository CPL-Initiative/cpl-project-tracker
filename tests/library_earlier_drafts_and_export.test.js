// Edit text and the two exports on every draft, earlier ones too, and a way back to an earlier draft (SC, in Sam's
// session, 2026-12-15: "i had asked for PDF and Word export buttons, but those don't appear. also, previously drafted
// docs don't have the edit button. if those can be added to all library docs, that would be great!"; lane
// docs/reference/lanes/library.md, S819). Module 3.3's Draft 3 was a short placeholder over two full drafts (S818), and
// nothing on the page reached Draft 2. Guards:
//   A. a record with more than one draft lists them by number under the draft's first line, the open one marked in
//      words; a record with one draft shows no list;
//   B. Export to PDF and Export to Word are words in the top row of the newest draft and of an earlier one, and of a
//      published web page's full page; a piece whose file is not a Library web page offers neither;
//   C. an earlier draft opens from the list, says it is an earlier draft, and offers Edit text and Make this the
//      newest draft;
//   D. ⭐ Make this the newest draft stores a copy as a new draft row and points the record at it, guarded on the draft
//      that was newest, which joins the record's earlier drafts; the earlier draft's own row is never changed;
//   E. ⭐ Restore then names the draft that was newest again;
//   F. ⭐ Edit text on an earlier draft saves its words as the newest draft, guarded the same way;
//   G. ⭐ if a newer draft reached the record after the typing began, nothing is saved;
//   H. while changes are asked (not yet drafted), a copy of an earlier draft becomes the draft the request builds on.
//
// Run: node tests/library_earlier_drafts_and_export.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
const settleN = async (n) => { for (let i = 0; i < n; i++) await settle(); };

const REC = "55555555-5555-5555-5555-555555555555", PUB = "44444444-4444-4444-4444-444444444444", FILE = "33333333-3333-3333-3333-333333333333";
const D1 = "11111111-1111-1111-1111-111111111111", D2 = "22222222-2222-2222-2222-222222222222", D3 = "66666666-6666-6666-6666-666666666666";
const NEW = "88888888-8888-8888-8888-888888888888";
const html = (words) => '<!doctype html><html lang="en"><head><title>Module 3.3</title></head><body><main><h1>Module 3.3</h1><p>' + words + "</p></main></body></html>";
const DRAFTS = {}; DRAFTS[D1] = html("The first full draft."); DRAFTS[D2] = html("The second full draft."); DRAFTS[D3] = html("A short placeholder.");

function newPiece(over) {
  return Object.assign({ id: REC, slug: "module-3-3", title: "Module 3.3 - Counseling Faculty", kind: "visual", status: "draft", url: null, home: "web",
    public_listed: false, version: "1", seen_by: "team", sources: [], versions: [], added_by: "Sam", created_at: "2026-12-15T17:00:00Z", updated_at: "2026-12-15T21:00:00Z",
    regen: { requested_at: "2026-12-15T17:30:00Z", requested_by: "Sam", new_piece: true, ready_at: "2026-12-15T20:56:00Z", draft_id: D3, draft_url: null,
      earlier: [{ draft_id: D1, ready_at: "2026-12-15T17:40:00Z" }, { draft_id: D2, ready_at: "2026-12-15T18:40:00Z" }] } }, over || {});
}
const published = () => ({ id: PUB, slug: "ell-iet", title: "ELL IET Starting Points", kind: "visual", status: "approved",
  url: "https://cpl-initiative.github.io/cpl-project-tracker/library/ell-iet/", home: "web", public_listed: true, version: "5", seen_by: "public",
  sources: [], versions: [], added_by: "Sam", created_at: "2026-11-01T17:00:00Z", updated_at: "2026-11-02T18:00:00Z", regen: null });
const fileOnly = () => ({ id: FILE, slug: "a-deck", title: "A deck", kind: "deck", status: "approved", url: "https://studentrcc.sharepoint.com/sites/x/deck.pptx", home: "sharepoint",
  public_listed: false, version: "1", seen_by: "team", sources: [], versions: [], added_by: "Sam", created_at: "2026-11-01T17:00:00Z", updated_at: "2026-11-01T18:00:00Z", regen: null });

function load(rows) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/#library/cards", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, writes = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Kristen");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true });
  w.fetch = function (url, init) {
    url = String(url);
    const method = (init && init.method) || "GET";
    if (method !== "GET") writes.push({ url, method, body: JSON.parse((init && init.body) || "{}") });
    if (/cpl_library_drafts/.test(url)) {
      if (method === "POST") return response(201, [{ id: NEW }]);
      const m = /id=eq\.([0-9a-f-]+)/.exec(url), id = m && m[1];
      return response(200, id && DRAFTS[id] ? [{ id, html: DRAFTS[id], slug: "module-3-3", library_id: REC, summary: "", request: {} }] : []);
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
  return { w, doc: w.document, writes, M: w.CPL_LIBRARY, rows };
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }
function post(w, data, source) { w.dispatchEvent(new w.MessageEvent("message", { data, origin: "null", source })); }
const patches = (env) => env.writes.filter((x) => /rest\/v1\/cpl_library\?id=eq\./.test(x.url) && x.method === "PATCH");
const posts = (env) => env.writes.filter((x) => /cpl_library_drafts/.test(x.url) && x.method === "POST");

(async () => {
  // ── A, B, C: the list of drafts and the words in the top row ──────────
  let env = load([newPiece(), published(), fileOnly()]), w = env.w, doc = env.doc;
  await env.M.activate(); await settle();
  await env.M._openDraft(D3, REC); await settleN(4);
  const sec = () => doc.getElementById("lib-draftsec");
  const names = () => Array.prototype.map.call(sec().querySelectorAll(".lib-drafts > *:not(.lib-hint)"), (x) => x.firstChild.nodeValue.trim());
  check("A: the record's drafts are listed by number, the open one marked in words",
    names().join(" | ") === "Draft 1 | Draft 2 | The newest (open)" && sec().querySelector(".lib-draftcur[aria-current]"), names().join(" | "));
  const top = () => sec().querySelector(".lib-dtop .lib-bacts");
  const words = (host) => Array.prototype.map.call(host.querySelectorAll("button"), (b) => b.firstChild.nodeValue.trim());
  check("B: the newest draft's top row reads Edit text, Export to PDF, Export to Word, Copy link, Close",
    words(top()).join(" | ") === "Edit text | Export to PDF | Export to Word | Copy link | Close", words(top()).join(" | "));
  check("B: the two exports are underlined words, each naming what it exports for a screen reader",
    Array.prototype.every.call(top().querySelectorAll("[data-exportpdf],[data-exportword]"), (b) => b.classList.contains("lib-word") && /this draft of Module 3\.3/.test(b.textContent) && b.getAttribute("data-exportfrom") === "draft"));
  check("B: the export's answer has a status line of its own", !!doc.getElementById("lib-exportsaid-draft") && doc.getElementById("lib-exportsaid-draft").getAttribute("role") === "status");

  const d2 = Array.prototype.filter.call(sec().querySelectorAll("[data-draftopen]"), (b) => b.getAttribute("data-draftopen") === D2)[0];
  check("C: an earlier draft's word opens that draft", !!d2 && d2.classList.contains("lib-word"));
  click(w, d2); await settleN(4);
  check("C: the earlier draft says which draft it is and that a newer one is on the record",
    /Draft 2 of Module 3\.3 - Counseling Faculty, an earlier draft/.test(doc.getElementById("lib-draftsec-t").textContent) && /This is an earlier draft; a newer one is on the record\./.test(sec().textContent) &&
    names().join(" | ") === "Draft 1 | Draft 2 (open) | The newest", sec().textContent.slice(0, 300));
  check("C: the earlier draft offers Edit text, both exports and Make this the newest draft; the publish steps stay with the newest",
    words(top()).join(" | ") === "Edit text | Export to PDF | Export to Word | Copy link | Close" && !!sec().querySelector("[data-makenewest].lib-word") && !sec().querySelector(".lib-dnext"),
    words(top()).join(" | "));
  check("C: the earlier draft is the one in the frame", /The second full draft\./.test(doc.getElementById("lib-draftframe").srcdoc));

  // ── D and E: Make this the newest draft, then Restore ─────────────────
  click(w, sec().querySelector("[data-makenewest]")); await settleN(6);
  const p = posts(env)[0], u = patches(env)[0];
  check("D: ⭐ a copy of the earlier draft is stored as a new draft row, in the presser's name",
    p && p.body.html === DRAFTS[D2] && p.body.based_on === "draft:" + D2 && p.body.made_by === "Kristen" && p.body.request.make_newest === true && /made Draft 2 the newest draft again/.test(p.body.summary),
    JSON.stringify(p && p.body).slice(0, 300));
  check("D: ⭐ the record names the copy, guarded on the draft that was newest, which joins the earlier drafts",
    u && u.url.indexOf("regen->>draft_id=eq." + D3) >= 0 && u.body.regen.draft_id === NEW && u.body.regen.earlier.map((x) => x.draft_id).join() === [D1, D2, D3].join() &&
    u.body.regen.edit.from === D3 && u.body.regen.edit.to === NEW && u.body.regen.edit.source === D2 && u.body.regen.drafted_with === "make-newest", JSON.stringify(u));
  check("D: ⭐ no write touches the earlier draft's own row or anything public",
    env.writes.length === 2 && !env.writes.some((x) => x.method === "PATCH" && /cpl_library_drafts/.test(x.url)) && !JSON.stringify(env.writes.map((x) => x.body)).match(/public_listed|"url"|"status"|public_summary/), JSON.stringify(env.writes.map((x) => x.method + " " + x.url)));
  DRAFTS[NEW] = DRAFTS[D2];
  await settleN(4);
  check("D: the copy is open as the newest draft, with the publish steps under it", names().join(" | ") === "Draft 1 | Draft 2 | Draft 3 | The newest (open)" && !!sec().querySelector(".lib-dnext"), names().join(" | "));
  const undo = sec().querySelector("[data-editundo]");
  check("E: Restore is offered on the copy", !!undo && /the draft that was newest before/.test(undo.textContent), undo && undo.textContent);
  if (undo) {
    click(w, undo); await settleN(6);
    const back = patches(env).slice(-1)[0];
    check("E: ⭐ Restore names the draft that was newest again and takes it back off the earlier list",
      back && back.url.indexOf("regen->>draft_id=eq." + NEW) >= 0 && back.body.regen.draft_id === D3 && back.body.regen.earlier.map((x) => x.draft_id).join() === [D1, D2].join() && back.body.regen.undone.draft_id === NEW,
      JSON.stringify(back && back.body));
  }

  // ── F: Edit text on an earlier draft ──────────────────────────────────
  env = load([newPiece()]); w = env.w; doc = env.doc;
  await env.M.activate(); await settle();
  await env.M._openDraft(D1, REC); await settleN(4);
  click(w, doc.querySelector("#lib-draftsec [data-edittext]")); await settle();
  let st = env.M._editText.state();
  check("F: the earlier draft takes typing in the sandboxed frame", st && st.draft === D1 && st.newest === D3 && !/allow-same-origin/.test(doc.getElementById("lib-draftframe").getAttribute("sandbox")));
  const marked = new w.DOMParser().parseFromString(doc.getElementById("lib-draftframe").srcdoc, "text/html");
  const pN = Array.prototype.filter.call(marked.querySelectorAll("[data-cpl-edit]"), (x) => x.tagName === "P")[0].getAttribute("data-cpl-edit");
  const edits = {}; edits[pN] = "The first full draft, corrected.";
  click(w, doc.querySelector("[data-editsave]"));
  post(w, { type: "cpl-edit-text", nonce: st.nonce, edits }, doc.getElementById("lib-draftframe").contentWindow);
  await settleN(6);
  const fp = posts(env)[0], fu = patches(env)[0];
  check("F: ⭐ the earlier draft's corrected words are stored as a new draft row made from it",
    fp && /The first full draft, corrected\./.test(fp.body.html) && fp.body.based_on === "draft:" + D1 && fp.body.request.edit_text === true && /of Draft 1/.test(fp.body.summary), JSON.stringify(fp && fp.body).slice(0, 300));
  check("F: ⭐ the record names it, guarded on the draft that was newest",
    fu && fu.url.indexOf("regen->>draft_id=eq." + D3) >= 0 && fu.body.regen.draft_id === NEW && fu.body.regen.earlier.map((x) => x.draft_id).join() === [D1, D2, D3].join() && fu.body.regen.edit.from === D3,
    JSON.stringify(fu));

  // ── G: a newer draft landed while typing ──────────────────────────────
  env = load([newPiece()]); w = env.w; doc = env.doc;
  await env.M.activate(); await settle();
  await env.M._openDraft(D1, REC); await settleN(4);
  click(w, doc.querySelector("#lib-draftsec [data-edittext]")); await settle();
  st = env.M._editText.state();
  env.rows[0].regen = Object.assign({}, env.rows[0].regen, { draft_id: "99999999-9999-9999-9999-999999999999", earlier: env.rows[0].regen.earlier.concat([{ draft_id: D3 }]) });
  st = env.M._editText.state();
  if (st) {
    click(w, doc.querySelector("[data-editsave]"));
    post(w, { type: "cpl-edit-text", nonce: st.nonce, edits }, doc.getElementById("lib-draftframe").contentWindow);
    await settleN(6);
  }
  check("G: the typing is still open when the newer draft lands, and the page says why nothing was saved", !!st && /A newer draft reached the record while you were editing/.test(doc.getElementById("library-root").textContent));
  check("G: ⭐ a newer draft that reached the record while typing stops the save: nothing is stored", !env.writes.length, JSON.stringify(env.writes.map((x) => x.method + " " + x.url)));

  // ── H: changes asked, not yet drafted ─────────────────────────────────
  env = load([newPiece({ refresh_note: "Add a section on counseling.", regen: { requested_at: "2026-12-15T21:30:00Z", requested_by: "Sam", new_piece: true, based_on_draft: D3,
    earlier: [{ draft_id: D1 }, { draft_id: D2 }, { draft_id: D3 }] } })]); w = env.w; doc = env.doc;
  await env.M.activate(); await settle();
  await env.M._openDraft(D2, REC); await settleN(4);
  const mk = doc.querySelector("#lib-draftsec [data-makenewest]");
  check("H: Make this the newest draft is offered while changes are asked", !!mk);
  if (mk) {
    click(w, mk); await settleN(6);
    const hu = patches(env)[0];
    check("H: ⭐ the copy becomes the draft the request builds on, guarded on the one it built on, and the request stays as asked",
      hu && hu.url.indexOf("regen->>based_on_draft=eq." + D3) >= 0 && hu.body.regen.based_on_draft === NEW && hu.body.regen.earlier.map((x) => x.draft_id).join() === [D1, D2, D3, NEW].join() &&
      hu.body.regen.requested_at === "2026-12-15T21:30:00Z" && !hu.body.regen.draft_id && !("refresh_note" in hu.body), JSON.stringify(hu));
  }

  // ── A and B: one draft, a published page, a file ──────────────────────
  env = load([newPiece({ regen: { requested_at: "2026-12-15T17:30:00Z", requested_by: "Sam", new_piece: true, ready_at: "2026-12-15T20:56:00Z", draft_id: D3, draft_url: null } }), published(), fileOnly()]);
  w = env.w; doc = env.doc;
  await env.M.activate(); await settle();
  await env.M._openDraft(D3, REC); await settleN(4);
  check("A: a record with one draft shows no list of drafts", !doc.querySelector(".lib-drafts") && !doc.querySelector("[data-makenewest]"));
  const ES = env.M._export;
  check("B: a published Library web page's full page offers both exports, read from its public address",
    /data-exportpdf="/.test(ES.words(env.rows[1], "full")) && /data-exportword="/.test(ES.words(env.rows[1], "full")) && ES.source(env.rows[1], "full").url === "https://cpl-initiative.github.io/cpl-project-tracker/library/ell-iet/",
    ES.words(env.rows[1], "full"));
  check("B: a piece whose file is not a Library web page offers neither export", ES.words(env.rows[2], "full") === "" && ES.source(env.rows[2], "full") === null);
  check("B: the full page's top row carries the exports beside Copy link and Close", /exportWords\(r, "full"\) \+ copyCtl\(r, "full"\) \+ closeBtn\("data-fullclose"/.test(SRC));
  check("B: Pages serves the export script", /^publish library_export\.js$/m.test(fs.readFileSync(".github/pages_allowlist.txt", "utf8")));
  check("B: each new control has its hint", ["data-exportpdf", "data-exportword", "data-makenewest", "data-draftearlier"].every((a) => SRC.indexOf('"' + a + '": "') >= 0));

  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + String(why).slice(0, 700))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " passed");
  if (bad) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
