// Make the draft works for a suffixed slug, and each Library step has one filled button (issue 4456; Sam approved it
// Dec 9, 2026).
//
// Sam pressed Draft it now on the ELL healthcare piece and was told to take it to a session. Its record's slug is
// ell-healthcare-pathways-cpl-starting-points-mw9tepdk; its page lives at library/ell-healthcare-pathways-cpl-starting-points/.
// The edge function built the page address from the slug, read a 404, and answered "a session revises it".
//
// Guards:
//   A. the page address: page_url.mjs (the edge function's choice), pagesFolder() in library.js and folder() in
//      scripts/library_publish.py (tests/library_publish_test.py) read the folder from the url, on the same cases; a
//      url that is not a Library Pages address falls back to the slug in the function and offers no Make the draft;
//   B. the edge function builds its page address from pageFolderFor(), and no reply sends anyone to a session;
//   C. the card: a suffixed-slug record offers Make the draft, the one filled button in its box, with the line that
//      says it is made right here in about a minute; Copy for a session sits behind Other ways to make it, closed;
//      the press returns a draft; a failed press says what went wrong and offers Try again, with no session;
//   D. where drafting here cannot work, Other ways to make it is open by default;
//   E. Sam's four changes: the List's title opens the piece itself and Open reads Details; Replace's submit is a
//      filled button; the status labels are plain text; Replace says, before the press, that a listed piece leaves
//      the Public Library at once and that What changed is kept in Version history only.
//
// Run: node tests/library_make_draft.test.js
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const FN = fs.readFileSync("chatbox/supabase/functions/library-revise-draft/index.ts", "utf8");
const CFG = JSON.parse(fs.readFileSync("kb/reference/library_replace_config.json", "utf8"));
const PAGES = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const FOLDER = "ell-healthcare-pathways-cpl-starting-points";
const SUFFIXED = FOLDER + "-mw9tepdk";

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));

function rec(over) {
  return Object.assign({ id: "44444444-4444-4444-4444-444444444444", slug: SUFFIXED, title: "ELL Healthcare Pathways CPL Starting Points",
    kind: "visual", occasion: "ELL", made_on: "2026-11-20", version: "1", status: "draft", seen_by: "public",
    home: "public_repo", url: PAGES + FOLDER + "/", refresh_note: "Add the Request Adopt links.",
    sources: [], versions: [], public_listed: true, updated_at: "2026-12-09T15:00:00Z",
    regen: { requested_at: "2026-12-09T15:10:00Z", requested_by: "Sam", publish: "show" } }, over || {});
}

function load(rows, onFetch, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/" + (opts.hash || "#library/cards"), runScripts: "dangerously" });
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
  if (opts.list) { const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l); }
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, calls, M: w.CPL_LIBRARY, doc: w.document, root: w.document.getElementById("library-root") };
}

// The cases every reader of a page address must agree on.
const CASES = [
  [PAGES + FOLDER + "/", FOLDER],
  [PAGES + FOLDER + "/index.html", FOLDER],
  [PAGES + FOLDER, FOLDER],
  [PAGES + FOLDER + "/?college=x#top", FOLDER],
  ["/library/" + FOLDER + "/", FOLDER],
  ["library/" + FOLDER + "/index.html", FOLDER],
  ["  " + PAGES + FOLDER + "/  ", FOLDER],
  ["https://claude.ai/artifact/abc", ""],
  ["https://studentrcc.sharepoint.com/sites/x/library/" + FOLDER + "/", ""],
  ["https://example.org/library/" + FOLDER + "/", ""],
  [PAGES, ""],
  [PAGES + "Bad_Folder/", ""],
  ["", ""],
  [null, ""],
];

(async function () {
  // ── A. the page address ──────────────────────────────────────────────────
  const U = await import(path.resolve("chatbox/supabase/functions/library-revise-draft/page_url.mjs"));
  const bad = CASES.filter(([u, want]) => U.pagesFolder(u) !== want);
  check("A: page_url.mjs reads the folder from every form of a Library Pages address, and nothing else", !bad.length, JSON.stringify(bad));
  check("A: ⭐ the suffixed-slug record's page is the folder its url names, not the slug (the 404 Sam hit)",
    U.pageUrlFor(rec()) === PAGES + FOLDER + "/" && U.pageUrlFor(rec()) !== PAGES + SUFFIXED + "/", U.pageUrlFor(rec()));
  check("A: a relative url names the folder too", U.pageUrlFor(rec({ url: "/library/" + FOLDER + "/" })) === PAGES + FOLDER + "/");
  check("A: a url that is not a Library Pages address falls back to the slug",
    U.pageUrlFor(rec({ url: "https://claude.ai/artifact/abc" })) === PAGES + SUFFIXED + "/" && U.pageUrlFor(rec({ url: null })) === PAGES + SUFFIXED + "/");
  check("A: no folder and no slug of a slug's shape gives no page to read",
    U.pageUrlFor(rec({ url: null, slug: "Not A Slug" })) === "" && U.pageFolderFor(rec({ url: PAGES + "Bad_Folder/", slug: "" })) === "");
  {
    const m = load([]);
    const badUi = CASES.filter(([u, want]) => m.M._pagesFolder(u) !== want);
    check("A: ⭐ library.js reads the same folder as the edge function on every case", !badUi.length, JSON.stringify(badUi));
    check("A: ⭐ canDraftHere offers Make the draft on the suffixed-slug record", m.M._canDraftHere(rec()) === true);
    check("A: and on a relative Pages url", m.M._canDraftHere(rec({ url: "/library/" + FOLDER + "/" })) === true);
    check("A: never on a record with no Library Pages copy to read",
      !m.M._canDraftHere(rec({ url: "https://claude.ai/artifact/abc" })) && !m.M._canDraftHere(rec({ url: PAGES + "Bad_Folder/" })) &&
      !m.M._canDraftHere(rec({ url: null })));
    check("A: canDraftHere and boxDraftsHere ask pagesFolder, never the url's prefix alone",
      /return !!\(pagesFolder\(r\.url\) && !sharePointOnly\(r\)/.test(SRC) && /if \(!pagesFolder\(r\.url\) \|\| sharePointOnly\(r\)\) return false;/.test(SRC) &&
      !/r\.url\.indexOf\(PUBLIC_PAGE\) === 0/.test(SRC));
  }

  // ── B. the edge function ─────────────────────────────────────────────────
  check("B: ⭐ the function builds the page address from pageFolderFor(r), never from the slug alone",
    /import \{ pageFolderFor, (?:pagesFolder, )?PAGES, SLUG \} from "\.\/page_url\.mjs";/.test(FN) && /: pageFolderFor\(r\);/.test(FN) &&
    /const pageUrl = PAGES \+ folder \+ "\/";/.test(FN) && !/PAGES \+ r\.slug/.test(FN));
  check("B: the SLUG guard checks the folder actually read (a new piece's slug, a revision's folder)",
    /const folder = isNew \? \(SLUG\.test\(r\.slug \|\| ""\) \? r\.slug : ""\) : pageFolderFor\(r\);/.test(FN) && /if \(!folder\) return reply\(409/.test(FN));
  check("B: ⭐ no reply sends the person to a session", !/session revises it|Copy the request|Copy the brief for a session|a session/i.test(FN.split("Deno.serve(")[1] || "x"));
  check("B: a page that does not open says which address and what it answered",
    /"The public copy at " \+ pageUrl \+ " did not open \(" \+ \(pr \? pr\.status : "no answer"\) \+ "\), so no draft was made\."/.test(FN));

  // ── C. the card: Make the draft ──────────────────────────────────────────
  {
    const r = rec();
    let sent = null;
    const m = load([r], function (url, init) {
      if (/library-revise-draft/.test(url)) { sent = { url, init }; return response(200, { draft_id: "d9", summary: "Added the Request Adopt links.", edits: 2 }); }
      return null;
    });
    await m.M.activate(); await settle();
    const st = m.root.querySelector("#lib-st-" + r.id);
    const btn = st && st.querySelector('[data-draftnowform="' + r.id + '"] button[type="submit"]');
    check("C: ⭐ the suffixed-slug record offers Revise the draft (a published piece, Sam 2026-12-15)", !!btn && btn.textContent === "Revise the draft", st ? st.textContent.slice(0, 300) : "no state block");
    check("C: ⭐ a filled .lib-btn.primary, the only filled button in its box",
      !!btn && btn.classList.contains("lib-btn") && btn.classList.contains("primary") && st.querySelectorAll(".lib-btn.primary").length === 1);
    check("C: its status line says the draft is made right here in about a minute", /Make the draft makes it right here, in about a minute/.test(st.textContent), st.textContent);
    check("C: ⭐ Copy for a session sits behind Other ways to make it, closed where drafting here works",
      st.querySelector('[data-otherways="' + r.id + '"]').getAttribute("aria-expanded") === "false" && !st.querySelector("[data-request]") &&
      !/Copy the request|Copy for a session|starts it in a session/.test(st.textContent), st.textContent);
    check("C: Change what you asked and Other ways to make it are underlined words",
      st.querySelector('[data-change="' + r.id + '"]').classList.contains("lib-word") && st.querySelector('[data-otherways="' + r.id + '"]').classList.contains("lib-word"));
    click(m.w, st.querySelector('[data-otherways="' + r.id + '"]'));
    const st2 = m.root.querySelector("#lib-st-" + r.id);
    check("C: Other ways to make it opens to Copy for a session",
      st2.querySelector('[data-otherways="' + r.id + '"]').getAttribute("aria-expanded") === "true" &&
      /Copy for a session/.test(st2.querySelector('.lib-other [data-request="' + r.id + '"]').textContent));
    click(m.w, st2.querySelector('[data-otherways="' + r.id + '"]'));
    check("C: and closes again", !m.root.querySelector("#lib-st-" + r.id + " [data-request]"));
    const f = m.root.querySelector('[data-draftnowform="' + r.id + '"]');
    f.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    await settle(); await settle();
    const body = sent ? JSON.parse(sent.init.body) : {};
    check("C: ⭐ Make the draft sends the record's id to the edge function and returns a draft, not a session reply",
      body.id === r.id && body.by === "Sam" && /The draft is ready: Added the Request Adopt links\./.test(m.root.textContent) && !/session/i.test(m.root.querySelector(".lib-msg").textContent),
      m.root.textContent.slice(0, 400));
  }
  {
    const r = rec();
    let n = 0;
    const m = load([r], function (url) {
      if (/library-revise-draft/.test(url)) {
        n += 1;
        return n === 1 ? response(409, { error: "The public copy at " + PAGES + FOLDER + "/ did not open (503), so no draft was made." })
          : response(200, { draft_id: "d10", summary: "Added the links.", edits: 1 });
      }
      return null;
    });
    await m.M.activate(); await settle();
    m.root.querySelector('[data-draftnowform="' + r.id + '"]').dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    await settle(); await settle();
    const st = m.root.querySelector("#lib-st-" + r.id);
    const msg = st.querySelector(".lib-msg.err");
    const retry = st.querySelector('[data-draftretry="' + r.id + '"]');
    check("C: ⭐ a failed draft says what went wrong in plain words and offers Try again, with no session",
      !!msg && /did not open \(503\), so no draft was made/.test(msg.textContent) && !!retry && /^Try again/.test(retry.textContent) &&
      !/session/i.test(msg.textContent) && st.querySelector('[data-otherways="' + r.id + '"]').getAttribute("aria-expanded") === "false",
      st.textContent.slice(0, 400));
    click(m.w, retry);
    await settle(); await settle();
    check("C: Try again makes the draft again", n === 2 && /The draft is ready: Added the links\./.test(m.root.textContent) && !m.root.querySelector("[data-draftretry]"));
  }

  // ── D. where drafting here cannot work ───────────────────────────────────
  {
    const r = rec({ url: "https://claude.ai/artifact/abc", home: "web", public_listed: false });
    const m = load([r]);
    await m.M.activate(); await settle();
    const st = m.root.querySelector("#lib-st-" + r.id);
    check("D: ⭐ with no public copy to read, there is no Make the draft and Other ways to make it is open",
      !st.querySelector("[data-draftnowform]") && st.querySelector('[data-otherways="' + r.id + '"]').getAttribute("aria-expanded") === "true" &&
      !!st.querySelector('.lib-other [data-request="' + r.id + '"]'), st.textContent.slice(0, 300));
  }
  check("D: the Library names no session where drafting here is possible",
    /if \(canDraftHere\(r\)\) return esc\("Changes asked by "/.test(SRC) && !/Copy the request starts it/.test(SRC) && !/"Draft it now"|>Draft it now</.test(SRC));

  // ── E. Sam's four changes, and one filled button per step ────────────────
  {
    const r = rec({ regen: { requested_at: "2026-12-09T15:10:00Z", requested_by: "Sam", publish: "show", ready_at: "2026-12-09T15:12:00Z", draft_id: "d9" } });
    const m = load([r]);
    await m.M.activate(); await settle();
    const st = m.root.querySelector("#lib-st-" + r.id);
    const rep = st.querySelector('[data-regenokform="' + r.id + '"] button[type="submit"]');
    check("E: Replace the public copy finishes its step as the one filled button", !!rep && rep.classList.contains("primary") &&
      st.querySelectorAll(".lib-btn.primary").length === 1 && /^Replace the public copy/.test(rep.textContent));
    const chip = m.root.querySelector(".lib-chip");
    check("E: the status is a list item, never a control", !!chip && chip.tagName === "LI" && !chip.querySelector("button, a"));
  }
  check("E: ⭐ the status label has no border, fill or pill shape",
    /\.lib-chip\{font-size:\.85rem;font-weight:400;padding:0;border:0;border-radius:0;color:var\(--text-muted\);background:none;cursor:default;\}/.test(SRC));
  {
    const rows = [rec({ id: "l1", regen: null, refresh_note: null }), rec({ id: "l2", slug: "a-memo", title: "A memo", url: null, regen: null, refresh_note: null, public_listed: false })];
    const m = load(rows, null, { hash: "#library", list: true });
    await m.M.activate(); await settle();
    const rowOf = (title) => Array.prototype.filter.call(m.doc.querySelectorAll("#lib-list tbody tr"), (tr) => tr.textContent.indexOf(title) >= 0)[0];
    // The row's Open opens Details in the section; the title is a button that opens the newest draft (S801 item 2).
    const t1 = rowOf("ELL Healthcare") && rowOf("ELL Healthcare").querySelector("td b.libl-tplain button[data-titleopen]");
    const d1 = rowOf("ELL Healthcare") && rowOf("ELL Healthcare").querySelector('[data-baropen="l1"]');
    check("E: ⭐ the List's title opens the piece, and the row's Open reads Open", !!t1 && /^Open/.test(d1 ? d1.textContent : ""),
      rowOf("ELL Healthcare") ? rowOf("ELL Healthcare").textContent : "no row");
    click(m.w, d1); await settle();
    click(m.w, m.doc.querySelector('[data-barfull="l1"]')); await settle();
    const full = m.doc.getElementById("lib-full");
    check("E: ⭐ Open full page shows the piece itself, in a section", !!full && !!full.querySelector('iframe.lib-doc[src="' + PAGES + FOLDER + '/"]') && !!m.doc.getElementById("lib-bar"));
    click(m.w, m.doc.querySelector('[data-fullclose]')); click(m.w, m.doc.querySelector('[data-barclose]')); await settle();
    click(m.w, rowOf("A memo").querySelector('[data-baropen="l2"]')); await settle();
    check("E: a piece with no file yet opens its Details instead", !m.doc.getElementById("lib-full") && !!m.doc.getElementById("lib-bar") &&
      /A memo/.test(m.doc.getElementById("lib-bar-t").textContent));
    click(m.w, m.doc.querySelector('[data-barclose]')); await settle();
    click(m.w, rowOf("ELL Healthcare").querySelector('[data-barrep="l1"]')); await settle(); await settle();
    const form = m.doc.querySelector('form[data-repform="l1"]');
    const go = m.doc.getElementById("lr-go");
    check("E: ⭐ Replace's submit is a filled .lib-btn.primary, the one filled button in its step",
      !!go && go.classList.contains("lib-btn") && go.classList.contains("primary") && form.querySelectorAll(".lib-btn.primary").length === 1);
    const say = (m.doc.getElementById("lr-say") || {}).textContent || "", listed = (m.doc.getElementById("lr-listed") || {}).textContent || "";
    check("E: ⭐ before the press, Replace says a listed piece leaves the Public Library at once",
      /takes it off the Public Library at once/.test(listed) && form.textContent.indexOf(listed) < form.textContent.indexOf(go.textContent), listed);
    check("E: ⭐ and that What changed is kept in Version history only, never read by a rebuild",
      /What changed note is kept in Version history only; no rebuild or draft reads it/.test(say) && /kept in Version history only/.test(m.doc.querySelector('label[for="lr-note"]').textContent), say);
    check("E: the help names the new version, never promises links (the Library is going upload-only)",
      m.doc.querySelector('label[for="lr-url"]').textContent === "The new version" && !/\blinks?\b/i.test(CFG.words.link_label + CFG.words.link_hint + CFG.words.need_link + CFG.words.new_empty) &&
      /upload-only/.test(SRC) && /Files live in the Library itself/.test(SRC));
  }

  let pass = 0;
  results.forEach(([n, okk, why]) => { if (okk) pass += 1; console.log((okk ? "ok   " : "FAIL ") + n + (okk || !why ? "" : "  — " + why)); });
  console.log("\nlibrary_make_draft.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
