// Edit text on a published Library page (SC, in Sam's session, 2026-12-15: "previously drafted docs don't have the
// edit button. if those can be added to all library docs, that would be great!"; lane docs/reference/lanes/library.md,
// S819). A published web page with no request open has no draft to type into, so Edit text starts one from the public
// copy and opens it taking typing. Guards:
//   A. Edit text is offered on a published Library web page with no request open, in its full page's top row and in
//      its sidebar; never on a file kept elsewhere, a new piece, or a piece with a request open;
//   B. ⭐ the draft it starts is the public copy as library-revise-draft would read it: the stamps Pages adds and the
//      Ask Sierra chip are off (the same patterns as the function's unstamp and withoutSierra), and nothing else moved;
//   C. ⭐ the record is pointed at the draft only while no request is open (the write is guarded), and keeps the
//      request it had, so Cancel can put it back;
//   D. the draft opens taking typing, in the sandboxed frame;
//   E. ⭐ Cancel before any save puts the record's request back as it was, guarded on the started draft; no public
//      field is ever written;
//   F. a request that reached the record meanwhile is never overwritten.
//
// Run: node tests/library_edit_text_on_published.test.js
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
function response(status, body, text) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body), text: () => Promise.resolve(text != null ? text : JSON.stringify(body)) });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
const settleN = async (n) => { for (let i = 0; i < n; i++) await settle(); };

const PUB = "44444444-4444-4444-4444-444444444444", FILE = "33333333-3333-3333-3333-333333333333", NEWP = "55555555-5555-5555-5555-555555555555", ASKED = "77777777-7777-7777-7777-777777777777";
const NEW = "88888888-8888-8888-8888-888888888888";
const URL_ = "https://cpl-initiative.github.io/cpl-project-tracker/library/ell-iet/";
const CORE = '<main><h1>ELL IET</h1><p>Credit starts with a credential.</p><ul><li>One step</li></ul></main>';
const LIVE = '<!doctype html><html lang="en"><head><title>ELL IET</title><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="../piece.css?v=ab12cd34">' +
  '<style>:root{--sierra-bar-bg:#fff;}</style>\n</head><body>' + CORE +
  '\n  <!-- Ask Sierra: the chip a published page carries -->\n  <script src="../../sierra/sidebar.js?v=ec58e874" defer></script>\n<script src="../piece_header.js?v=0011aabb"></script></body></html>';

const base = (over) => Object.assign({ kind: "visual", status: "approved", home: "web", public_listed: true, version: "5", seen_by: "public", sources: [], versions: [], added_by: "Sam",
  created_at: "2026-11-01T17:00:00Z", updated_at: "2026-11-02T18:00:00Z", regen: null }, over);
function rowsNow() {
  return [base({ id: PUB, slug: "ell-iet", title: "ELL IET Starting Points", url: URL_ }),
    base({ id: FILE, slug: "a-deck", title: "A deck", kind: "deck", url: "https://studentrcc.sharepoint.com/sites/x/deck.pptx", home: "sharepoint", public_listed: false }),
    base({ id: NEWP, slug: "new-one", title: "A new piece", status: "requested", url: null, public_listed: false }),
    base({ id: ASKED, slug: "asked", title: "A piece with a request", url: "https://cpl-initiative.github.io/cpl-project-tracker/library/asked/", refresh_note: "Add a section.",
      regen: { requested_at: "2026-12-15T10:00:00Z", requested_by: "Sam", publish: "show" } })];
}
function load(rows, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/#library/cards", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, writes = [], reads = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Kristen");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true });
  w.fetch = function (url, init) {
    url = String(url);
    const method = (init && init.method) || "GET";
    if (method !== "GET") writes.push({ url, method, body: JSON.parse((init && init.body) || "{}") });
    if (url === URL_) { reads.push(url); return response(200, null, LIVE); }
    if (/cpl_library_drafts/.test(url)) return response(method === "POST" ? 201 : 200, method === "POST" ? [{ id: NEW }] : []);
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|map_colleges/.test(url)) return response(200, []);
    if (/rest\/v1\/cpl_library\?id=eq\./.test(url) && method === "PATCH") {
      const id = decodeURIComponent(url.split("id=eq.")[1].split("&")[0]), body = JSON.parse(init.body || "{}");
      const open = /regen->>requested_at=is\.null/.test(url), named = /regen->>draft_id=eq\.([^&]+)/.exec(url);
      const hit = rows.filter((r) => r.id === id && (!open || !(r.regen && r.regen.requested_at)) && (!named || (r.regen && r.regen.draft_id === decodeURIComponent(named[1]))) && !opts.raced);
      hit.forEach((r) => Object.assign(r, body));
      return response(200, hit.map((r) => ({ id: r.id })));
    }
    return response(200, rows);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, writes, reads, M: w.CPL_LIBRARY, rows };
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }

(async () => {
  let env = load(rowsNow()), w = env.w, doc = env.doc;
  await env.M.activate(); await settle();
  const EP = env.M._editPublic, byId = (id) => env.rows.filter((r) => r.id === id)[0];
  check("A: Edit text is offered on a published Library web page with no request open", EP.can(byId(PUB)) && /data-editpublic="/.test(EP.word(byId(PUB))) && /^<button type="button" class="lib-word"/.test(EP.word(byId(PUB))));
  check("A: never on a file kept elsewhere, a new piece, or a piece with a request open", !EP.can(byId(FILE)) && !EP.can(byId(NEWP)) && !EP.can(byId(ASKED)) && EP.word(byId(FILE)) === "");
  check("A: the word sits in the full page's top row and in the sidebar's state block",
    /editPublicWord\(r\) \+ exportWords\(r, "full"\)/.test(SRC) && /next\.push\(reviseBtn\(r\), editPublicWord\(r\)\)/.test(SRC) && SRC.indexOf('"data-editpublic": "') >= 0);

  // ── B: the same page the function would read ──────────────────────────
  const fn = "chatbox/supabase/functions/library-revise-draft/";
  const A = await import(pathToFileURL(path.resolve(fn + "apply_edits.mjs")).href), N = await import(pathToFileURL(path.resolve(fn + "new_page.mjs")).href);
  const ours = EP.withoutSierra(EP.unstamp(LIVE)), theirs = N.withoutSierra(A.unstamp(LIVE));
  check("B: ⭐ the public copy is read as library-revise-draft reads it (unstamp, then withoutSierra)", ours === theirs, ours.slice(0, 300) + "\n" + theirs.slice(0, 300));
  check("B: ⭐ the stamps and the Ask Sierra chip are off, and the page's words and own script stay",
    !/\?v=/.test(ours) && !/sierra/i.test(ours) && ours.indexOf(CORE) >= 0 && /piece_header\.js"/.test(ours) && /<\/html>/.test(ours), ours);

  // ── C and D: start ────────────────────────────────────────────────────
  await EP.start(PUB); await settleN(8);
  const post = env.writes.filter((x) => /cpl_library_drafts/.test(x.url) && x.method === "POST")[0];
  const patch = env.writes.filter((x) => /rest\/v1\/cpl_library\?id=eq\./.test(x.url) && x.method === "PATCH")[0];
  check("C: the public copy is read fresh from its own address", env.reads.length === 1);
  check("C: ⭐ the started draft is the public copy, in the presser's name", post && post.body.html === ours && post.body.based_on === URL_ && post.body.made_by === "Kristen" && post.body.library_id === PUB &&
    post.body.request.edit_text_start === true && post.body.edits === 0, JSON.stringify(post && post.body).slice(0, 300));
  check("C: ⭐ the record names the draft only while no request is open, and keeps what it had",
    patch && /regen->>requested_at=is\.null/.test(patch.url) && patch.body.regen.draft_id === NEW && patch.body.regen.ready_at && patch.body.regen.publish === "show" &&
    patch.body.regen.drafted_with === "edit-text-start" && patch.body.regen.started_from === null && Object.keys(patch.body).sort().join() === "regen,updated_by", JSON.stringify(patch));
  const st = env.M._editText.state(), f = doc.getElementById("lib-draftframe");
  check("D: the draft opens under the list, taking typing", st && st.draft === NEW && st.rec === PUB && !!f && /data-cpl-edit=/.test(f.srcdoc) && !!doc.querySelector("[data-editsave]"),
    doc.getElementById("library-root").textContent.slice(0, 300));
  check("D: ⭐ the frame keeps its sandbox, with no allow-same-origin", f && !/allow-same-origin/.test(f.getAttribute("sandbox")));
  check("D: the started draft is the public copy's draft: the head says the public copy stays", /stays? (public|as it is) until you replace it/.test(doc.getElementById("lib-draftsec").textContent), doc.getElementById("lib-draftsec").textContent.slice(0, 300));

  // ── E: Cancel before any save ─────────────────────────────────────────
  click(w, doc.querySelector("[data-editcancel]")); await settleN(6);
  const drop = env.writes.filter((x) => x.method === "PATCH").slice(-1)[0];
  check("E: ⭐ Cancel puts the record's request back as it was, guarded on the started draft",
    drop && drop !== patch && drop.url.indexOf("regen->>draft_id=eq." + NEW) >= 0 && drop.body.regen === null && byId(PUB).regen === null, JSON.stringify(drop));
  check("E: the draft closes and the page says the public copy stands", !doc.getElementById("lib-draftframe") && /Nothing was saved\. The public copy stands as it is\./.test(doc.getElementById("library-root").textContent));
  check("E: ⭐ no write touches a public field, the page's address or a draft row",
    env.writes.length === 3 && !JSON.stringify(env.writes.map((x) => x.body.regen ? Object.keys(x.body) : [])).match(/public|url|status|version/) && !env.writes.some((x) => /cpl_library_drafts/.test(x.url) && x.method !== "POST"),
    JSON.stringify(env.writes.map((x) => x.method + " " + x.url)));
  check("E: Edit text is offered again", EP.can(byId(PUB)));

  // ── F: a request reached the record meanwhile ─────────────────────────
  env = load(rowsNow(), { raced: true }); w = env.w; doc = env.doc;
  await env.M.activate(); await settle();
  await env.M._editPublic.start(PUB); await settleN(8);
  check("F: a request that reached the record meanwhile is never overwritten: the page says so and no edit starts",
    !env.M._editText.state() && env.rows[0].regen === null && /A request reached this piece meanwhile/.test(doc.getElementById("library-root").textContent), doc.getElementById("library-root").textContent.slice(0, 200));

  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + String(why).slice(0, 700))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " passed");
  if (bad) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
