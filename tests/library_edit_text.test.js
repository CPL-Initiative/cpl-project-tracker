// Edit text in the Library's draft view (Sam, 2026-12-15: "how hard would it be to allow user to edit right in the
// draft?", then "yes, build it as mocked and add Edit text"; lane docs/reference/lanes/library.md, S810/S811).
//
// The frame keeps its sandbox (no allow-same-origin): a script in the srcdoc posts the typed words out, and the
// Library puts them back into the stored draft, sanitized, as a new draft row. Guards:
//   A. markEditable marks headings, paragraphs, list items and the quiz's legend and choice words (never the radio,
//      the contents nav, a script or a block that holds another block);
//   B. ⭐ the sanitizer drops an injected script, an injected handler and a javascript: or data: address, drops a
//      tag the element never had, and keeps the page's own scripts and a handler the page already carried;
//   C. ⭐ a message counts only from the draft frame's own window, the sandbox's opaque origin and this edit's nonce;
//   D. the draft view: Edit text on a ready newest draft, the frame keeps its sandbox and gets the edit script, a
//      message from another window is ignored, Save stores a new draft row (the words, no injected script) and points
//      the record at it, guarded on the draft it was made from, and never touches the public copy;
//   E. Restore points the record back at the draft before the edit;
//   F. Cancel drops what was typed and stores nothing.
//
// Run: node tests/library_edit_text.test.js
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

const REC = "55555555-5555-5555-5555-555555555555";
const DRAFT = "66666666-6666-6666-6666-666666666666";
const NEW_DRAFT = "88888888-8888-8888-8888-888888888888";
const PAGE_SCRIPT = '<script data-theme>document.documentElement.dataset.t="light";</script>';
const DRAFT_HTML = '<!doctype html><html lang="en"><head><title>Module 3.3</title>' + PAGE_SCRIPT + '</head><body><main>' +
  '<nav><ul><li><a href="#h-a">Steps</a></li></ul></nav>' +
  '<section aria-labelledby="h-a"><h2 id="h-a">Steps</h2><p>Faculty review each request.</p>' +
  '<p>Call <button type="button" onclick="go()">Go</button> now.</p>' +
  '<ul><li>First step</li><li>Second <a href="https://example.org/" onclick="track()">link</a></li></ul></section>' +
  '<section aria-labelledby="h-take-a-quiz"><h2 id="h-take-a-quiz">Take a Quiz</h2>' +
  '<fieldset class="card"><legend>1. Who decides?</legend><label><input type="radio" name="q1" value="a"> Faculty</label>' +
  '<label><input type="radio" name="q1" value="b"> The student</label>' +
  '<details><summary>Show the answer</summary><p>Faculty, in the discipline.</p></details></fieldset></section></main>' +
  '<script src="quiz.js"></script></body></html>';

function rec(over) {
  return Object.assign({ id: REC, slug: "module-3-3", title: "Module 3.3 - Counseling Faculty", kind: "visual", status: "approved",
    url: "https://cpl-initiative.github.io/cpl-project-tracker/library/module-3-3/", home: "web", public_listed: true, version: "1",
    seen_by: "public", sources: [], versions: [], added_by: "Sam", created_at: "2026-12-15T17:00:00Z", updated_at: "2026-12-15T18:00:00Z",
    regen: { requested_at: "2026-12-15T17:30:00Z", requested_by: "Sam", publish: "show", ready_at: "2026-12-15T17:40:00Z", draft_id: DRAFT, draft_url: null } }, over || {});
}

function load(rows) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/#library/cards", runScripts: "dangerously", pretendToBeVisual: true });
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
      return response(200, [{ id: DRAFT, html: DRAFT_HTML, slug: "module-3-3", library_id: REC, summary: "", request: {} }]);
    }
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|map_colleges/.test(url)) return response(200, []);
    if (/rest\/v1\/cpl_library\?id=eq\./.test(url) && method === "PATCH") {
      const id = decodeURIComponent(url.split("id=eq.")[1].split("&")[0]), body = JSON.parse(init.body || "{}");
      const guard = /regen->>draft_id=eq\.([^&]+)/.exec(url);
      const hit = rows.filter((r) => r.id === id && (!guard || (r.regen && r.regen.draft_id === decodeURIComponent(guard[1]))));
      hit.forEach((r) => Object.assign(r, body));
      return response(200, hit.map((r) => ({ id: r.id })));
    }
    return response(200, rows);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, writes, M: w.CPL_LIBRARY };
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }
function post(w, data, source, origin) {
  w.dispatchEvent(new w.MessageEvent("message", { data, origin: origin === undefined ? "null" : origin, source }));
}

(async () => {
  // ── A and B: marking and the sanitizer, on their own ──────────────────
  const env0 = load([rec()]);
  const E = env0.M._editText;
  const parsed = new env0.w.DOMParser().parseFromString(DRAFT_HTML, "text/html");
  const count = E.mark(parsed);
  const marked = Array.prototype.map.call(parsed.querySelectorAll("[data-cpl-edit]"), (x) => x.tagName + ":" + x.textContent.trim());
  check("A: the headings, paragraphs, list items and the quiz's legend and choices are marked",
    ["H2:Steps", "P:Faculty review each request.", "LI:First step", "LI:Second link", "H2:Take a Quiz", "LEGEND:1. Who decides?", "SPAN:Faculty", "SPAN:The student", "P:Faculty, in the discipline."]
      .every((x) => marked.indexOf(x) >= 0) && count === marked.length, marked.join(" | "));
  check("A: the contents nav, a paragraph holding a button and the answer's summary are left alone",
    !parsed.querySelector("nav [data-cpl-edit]") && !marked.some((x) => /Go/.test(x)) && !parsed.querySelector("summary[data-cpl-edit]"), marked.join(" | "));
  check("A: a quiz choice's radio stays outside the words that take typing",
    Array.prototype.every.call(parsed.querySelectorAll("label"), (l) => l.firstElementChild.tagName === "INPUT" && !l.querySelector("[data-cpl-edit] input")));

  const idx = (tagText) => marked.indexOf(tagText);
  const pN = idx("P:Faculty review each request."), liN = idx("LI:Second link"), chN = idx("SPAN:Faculty");
  const ed = {};
  ed[pN] = 'Faculty <b>in the discipline</b> review each request.<script>alert(1)</script><img src="x" onerror="alert(2)">' +
    '<a href="javascript:alert(3)">x</a><a href=" data:text/html,boo">y</a><iframe srcdoc="<script>alert(4)</script>"></iframe><span onmouseover="alert(5)">z</span>';
  ed[liN] = 'Second <a href="https://example.org/" onclick="track()">link</a>, now longer';
  ed[chN] = " Faculty in the discipline";
  const out = E.page(DRAFT_HTML, ed, false);
  const got = new env0.w.DOMParser().parseFromString(out.html, "text/html");
  check("B: ⭐ an injected script, iframe and handler are dropped",
    !/alert\(1\)|alert\(2\)|alert\(4\)|alert\(5\)/.test(out.html) && !/onerror|onmouseover/.test(out.html) && !got.querySelector("main iframe, main img"), out.html);
  check("B: ⭐ a javascript: or data: address that was not in the draft is dropped", !/javascript:|data:text/.test(out.html), out.html);
  check("B: ⭐ the page's own scripts are kept, word for word",
    out.html.indexOf(PAGE_SCRIPT) >= 0 && /<script src="quiz.js"><\/script>/.test(out.html) && got.querySelectorAll("script").length === 2, out.html);
  check("B: a handler the element already carried stays; the paragraph with its button is untouched",
    /onclick="track\(\)"/.test(out.html) && /<button type="button" onclick="go\(\)">Go<\/button>/.test(out.html));
  check("B: the typed words land, plain inline marks kept, and the edit's own marks are gone",
    /Faculty <b>in the discipline<\/b> review each request\./.test(out.html) && /, now longer<\/li>/.test(out.html) &&
    /<input type="radio" name="q1" value="a"> Faculty in the discipline<\/label>/.test(out.html) &&
    !/data-cpl-edit|data-cpl-wrap|contenteditable/.test(out.html), out.html);
  check("B: ⭐ nothing outside the edited words changes: the stored bytes around them are kept",
    out.html.slice(0, DRAFT_HTML.indexOf("<p>Faculty review") + 3) === DRAFT_HTML.slice(0, DRAFT_HTML.indexOf("<p>Faculty review") + 3) &&
    out.html.slice(out.html.indexOf("<p>Call")) .indexOf(DRAFT_HTML.slice(DRAFT_HTML.indexOf("<p>Call"), DRAFT_HTML.indexOf("<li>Second"))) === 0 &&
    out.html.endsWith(DRAFT_HTML.slice(DRAFT_HTML.indexOf("</label>\n") >= 0 ? 0 : DRAFT_HTML.indexOf('</label><label><input type="radio" name="q1" value="b">'))), out.html);
  const loose = DRAFT_HTML.replace("<p>Faculty review each request.</p>", "<p>Faculty review each request.<div>x</div>");
  const lp = new env0.w.DOMParser().parseFromString(loose, "text/html"); E.mark(lp);
  const lk = Array.prototype.findIndex.call(lp.querySelectorAll("[data-cpl-edit]"), (x) => /Faculty review/.test(x.textContent));
  check("B: a draft whose markup the parser had to repair is not rewritten: the save is refused",
    lk >= 0 && E.page(loose, { [lk]: "Changed words." }, false).html === null);
  check("B: three parts changed, each as Was and Now", out.changed.length === 3 && out.changed[0].was === "Faculty review each request.", JSON.stringify(out.changed));
  check("B: an unchanged edit changes nothing", E.page(DRAFT_HTML, (() => { const o = {}; o[pN] = "Faculty review each request."; return o; })(), false).changed.length === 0);

  // ── C: the message guard ──────────────────────────────────────────────
  const fw = { name: "frame" }, other = { name: "other" };
  const msg = { type: "cpl-edit-text", nonce: "abc", edits: { 1: "x" } };
  check("C: ⭐ the frame's own message, opaque origin and nonce, is taken", !!E.take({ data: msg, source: fw, origin: "null" }, fw, "abc"));
  check("C: ⭐ a message from another window is ignored", E.take({ data: msg, source: other, origin: "null" }, fw, "abc") === null);
  check("C: ⭐ a message from a real origin, or with another nonce, is ignored",
    E.take({ data: msg, source: fw, origin: "https://evil.example" }, fw, "abc") === null && E.take({ data: msg, source: fw, origin: "null" }, fw, "abd") === null);
  check("C: a message whose edits are not strings keyed by number is ignored",
    E.take({ data: { type: "cpl-edit-text", nonce: "abc", edits: { a: "x" } }, source: fw, origin: "null" }, fw, "abc") === null &&
    E.take({ data: { type: "cpl-edit-text", nonce: "abc", edits: { 1: { x: 1 } } }, source: fw, origin: "null" }, fw, "abc") === null);
  check("C: the edit script posts only to its parent and answers only its parent's ask with its nonce",
    /e\.source===P&&d&&d\.type==="cpl-edit-collect"&&d\.nonce===K/.test(E.script("n1")) && /P\.postMessage\(\{type:"cpl-edit-text",nonce:K/.test(E.script("n1")));

  // ── D: the draft view, Edit text, Save ────────────────────────────────
  const rows = [rec()];
  const env = load(rows), w = env.w, doc = env.doc;
  await env.M.activate(); await settle();
  await env.M._openDraft(DRAFT, REC); for (let i = 0; i < 4; i++) await settle();
  const editBtn = doc.querySelector("[data-edittext]");
  check("D: Edit text is an underlined word on the ready newest draft", !!editBtn && editBtn.classList.contains("lib-word") && /^Edit text/.test(editBtn.textContent),
    doc.getElementById("library-root").textContent.slice(0, 300));
  if (!editBtn) { report(); return; }
  click(w, editBtn);
  await settle();
  const st = env.M._editText.state();
  const f = doc.getElementById("lib-draftframe");
  check("D: ⭐ the frame keeps its sandbox, with no allow-same-origin", f && !/allow-same-origin/.test(f.getAttribute("sandbox")) && /allow-scripts/.test(f.getAttribute("sandbox")));
  check("D: the frame gets the marked draft and the edit script with this edit's nonce",
    st && f && f.srcdoc.indexOf("data-cpl-edit-script") >= 0 && f.srcdoc.indexOf(JSON.stringify(st.nonce)) >= 0 && /data-cpl-edit="0"/.test(f.srcdoc));
  check("D: Save and Cancel are words; Your next step waits while editing",
    !!doc.querySelector("[data-editsave].lib-word") && !!doc.querySelector("[data-editcancel].lib-word") && !doc.querySelector(".lib-dnext"));

  const edits = {}; edits[pN] = "Faculty in the discipline review each request.<script>steal()</script>";
  post(w, { type: "cpl-edit-text", nonce: st.nonce, edits }, w);
  check("D: ⭐ a message from another window does not reach the edit", Object.keys(env.M._editText.state().edits).length === 0);
  click(w, doc.querySelector("[data-editsave]"));
  post(w, { type: "cpl-edit-text", nonce: st.nonce, edits }, w);
  await settle();
  check("D: ⭐ Save stores nothing on another window's answer", !env.writes.length, JSON.stringify(env.writes));
  post(w, { type: "cpl-edit-text", nonce: st.nonce, edits }, doc.getElementById("lib-draftframe").contentWindow);
  for (let i = 0; i < 8; i++) await settle();
  const ins = env.writes.filter((x) => /cpl_library_drafts/.test(x.url) && x.method === "POST")[0];
  const upd = env.writes.filter((x) => /rest\/v1\/cpl_library\?id=eq\./.test(x.url) && x.method === "PATCH")[0];
  check("D: ⭐ Save stores a new draft row with the words and no injected script",
    ins && /Faculty in the discipline review each request\./.test(ins.body.html) && !/steal\(\)/.test(ins.body.html) &&
    ins.body.html.indexOf(PAGE_SCRIPT) >= 0 && ins.body.library_id === REC && ins.body.based_on === "draft:" + DRAFT && ins.body.edits === 1, JSON.stringify(ins));
  check("D: ⭐ the record points at the new draft, guarded on the draft it was made from",
    upd && upd.url.indexOf("regen->>draft_id=eq." + DRAFT) >= 0 && upd.body.regen.draft_id === NEW_DRAFT &&
    upd.body.regen.earlier.slice(-1)[0].draft_id === DRAFT && upd.body.regen.edit.from === DRAFT, JSON.stringify(upd));
  check("D: ⭐ Save never touches the public copy: no url, version, listing or approval, and Replace still waits",
    upd && Object.keys(upd.body).sort().join(",") === "regen,updated_by" && !upd.body.regen.approved_at && upd.body.regen.publish === "show" &&
    rows[0].url === rec().url && rows[0].version === "1" && rows[0].public_listed === true, JSON.stringify(upd && upd.body));
  check("D: the view moves to the new draft and editing ends", !env.M._editText.state() && /\/draft$/.test(w.location.hash) &&
    doc.getElementById("lib-draftframe") && doc.getElementById("lib-draftframe").srcdoc.indexOf("data-cpl-edit-script") < 0);

  // ── E: Restore ───────────────────────────────────────────────────────
  const undo = doc.querySelector("[data-editundo]");
  check("E: Restore is offered on the edited draft", !!undo && /^Restore/.test(undo.textContent));
  if (undo) {
    click(w, undo);
    for (let i = 0; i < 8; i++) await settle();
    const back = env.writes.filter((x) => x.method === "PATCH").slice(-1)[0];
    check("E: ⭐ Restore points the record back at the draft before the edit, guarded on the edited one",
      back && back.url.indexOf("regen->>draft_id=eq." + NEW_DRAFT) >= 0 && back.body.regen.draft_id === DRAFT && !back.body.regen.edit &&
      back.body.regen.undone.draft_id === NEW_DRAFT && !(back.body.regen.earlier || []).some((x) => x.draft_id === DRAFT), JSON.stringify(back && back.body));
  }

  // ── F: Cancel ────────────────────────────────────────────────────────
  const env2 = load([rec()]);
  await env2.M.activate(); await settle();
  await env2.M._openDraft(DRAFT, REC); for (let i = 0; i < 4; i++) await settle();
  const b2 = env2.doc.querySelector("[data-edittext]");
  if (b2) {
    click(env2.w, b2); await settle();
    const s2 = env2.M._editText.state();
    post(env2.w, { type: "cpl-edit-text", nonce: s2.nonce, edits }, env2.doc.getElementById("lib-draftframe").contentWindow);
    click(env2.w, env2.doc.querySelector("[data-editcancel]")); await settle();
    check("F: Cancel drops the typed words and stores nothing", !env2.M._editText.state() && !env2.writes.length);
  } else check("F: Cancel drops the typed words and stores nothing", false, "no Edit text");

  report();
})().catch((e) => { console.error(e); process.exit(1); });

function report() {
  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + String(why).slice(0, 600))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " passed");
  if (bad) process.exit(1);
}
