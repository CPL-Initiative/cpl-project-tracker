// A Library card shows one drafting bar, under Make the draft (Sam, 2026-12-10: "On a Library card, the drafting
// progress bar shows twice (top of the card and under Make the draft). Keep only the one under Make the draft.").
//
// Sam's screenshot was the card opened in its bottom bar: the bar's own redraftProgress() put a copy at the top, above
// Where it stands, and the card's message line put the same bar under Make the draft. The card now shows only the
// second. Under it, the message no longer says "This takes about a minute" while the bar counts the minutes left.
//
// Guards:
//   A. the card opened in the bottom bar shows exactly one drafting progressbar, after the Make the draft control;
//   B. the card in the cards view shows exactly one, after Make the draft;
//   C. while a part-at-a-time job shows its bar, no message on the card says "about a minute".
//
// Run: node tests/library_one_draft_bar.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
const ID = "55555555-5555-5555-5555-555555555555";
const PLAN = { title: "The New Exhibit Module Training Guide", sections: [{ id: "h-a", heading: "A" }, { id: "h-b", heading: "B" }, { id: "h-c", heading: "C" }] };
function rec() {
  return { id: ID, slug: "new-exhibit-module-training-guide", title: "The New Exhibit Module Training Guide",
    kind: "visual", status: "requested", url: null, home: "not_filed", public_listed: false, version: null, seen_by: "team",
    brief: { say: "A training guide for the new exhibit module." }, refresh_note: null, sources: [], versions: [], updated_at: "2026-12-10T16:00:00Z",
    regen: { requested_at: "2026-12-10T16:00:00Z", requested_by: "Sam", publish: "show" } };
}
function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/" + hash, runScripts: "dangerously" });
  const w = dom.window;
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.fetch = function (url, init) {
    url = String(url);
    if (/library-revise-draft/.test(url)) {
      const b = JSON.parse((init && init.body) || "{}");
      if (b.step === "plan") return response(200, { step: "plan", plan: PLAN });
      return new Promise(function () {}); // the part stays in flight, so the bar stays up
    }
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    return response(200, [rec()]);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, M: w.CPL_LIBRARY, doc: w.document };
}
// The Make the draft control: the submit button of the card's Make the draft form.
function makeDraftBtn(scope) {
  return Array.prototype.filter.call(scope.querySelectorAll("button"), (b) => /^\s*Make the draft\s*$/.test(b.textContent))[0];
}
function oneBarAfterMake(label, scope) {
  const bars = scope ? scope.querySelectorAll('[role="progressbar"][aria-label^="Drafting"]') : [];
  check(label + ": ⭐ exactly one drafting progressbar", bars.length === 1, String(bars.length));
  const btn = scope && makeDraftBtn(scope);
  check(label + ": the Make the draft control is on the card", !!btn);
  check(label + ": ⭐ the bar follows Make the draft in document order",
    !!btn && bars.length >= 1 && !!(btn.compareDocumentPosition(bars[0]) & 4 /* DOCUMENT_POSITION_FOLLOWING */));
  const said = Array.prototype.map.call(scope ? scope.querySelectorAll(".lib-msg") : [], (p) => p.textContent).join(" | ");
  check(label + ": ⭐ the message under the bar does not say \"about a minute\" while the bar counts the time left",
    !/about a minute/.test(said) && /minutes? left/.test(scope ? scope.textContent : ""), said);
  check(label + ": the message line still says Claude is drafting", /Claude is drafting/.test(said), said);
}

(async function () {
  // ── A. the card opened in the bottom bar ──────────────────────────────────
  {
    const m = load("#library/cards");
    await m.M.activate(); await settle();
    m.M._state.bar = { id: ID, mode: "view" };
    m.M._draftNow(ID, "Sam"); await settle(); await settle();
    oneBarAfterMake("A (bottom bar)", m.doc.getElementById("lib-bar"));
  }
  // ── B. the card in the cards view ─────────────────────────────────────────
  {
    const m = load("#library/cards");
    await m.M.activate(); await settle();
    m.M._draftNow(ID, "Sam"); await settle(); await settle();
    const st = m.doc.getElementById("lib-st-" + ID);
    oneBarAfterMake("B (cards view)", st && (st.closest("article, li, .lib-card") || st));
  }

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + name + (ok || why === undefined ? "" : "  -- " + why)); if (!ok) fail++; }
  console.log("library_one_draft_bar.test.js: " + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
