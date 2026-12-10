// Where each passage shows (Sam, 2026-12-10, 6:51 AM PT; #4513 PR 1).
//
// Sam's FAQ edits went into the tab's own copy of the FAQ and never reached
// the public funding page: the tab's editors did not say which text colleges
// read. Every passage now declares its audience, and every editor on the tab
// says it in words beside Edit. This guards:
//
//   1. THE CLASSIFICATION. Every key with an editor declares "public" or
//      "internal", as #4513 sorts them; every passage the public page paints is
//      declared public; the alias map for PR 3 is declared and nothing reads
//      through it yet (college_intro is not in it).
//   2. NO PUBLIC RENDERER READS AN INTERNAL KEY. Each internal key gets a
//      sentinel; the public page, rendered, shows none of them. The FAQ
//      renderer reads x_faq, never the tab's faq.
//   3. EVERY EDITOR SHOWS EXACTLY ONE CHIP on the tab, in the words its key
//      earns today, with the Preview link beside a public one; the save
//      receipt and the not-published line say where the words went.
//
// The public page's DOM, byte for byte unchanged by the chips, is guarded in
// tests/funding_model_page.test.js.
//
// Run from repo root: `npm test` (or `node tests/cpl_funding_text_audience.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { check, freshDom, boot, click, finish } = require("./lib/cpl_funding_harness.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("funding-model/index.html");
const editPage = read("funding-model/edit_page.js");

function pageDom() {
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/funding-model/" });
  const win = dom.window;
  win.CPL_FUNDING_NO_REMOTE = true;
  win.scrollTo = function () {};
  win.eval(read("cpl_funding_data.js"));
  win.eval(read("funding_model_payload.js"));
  win.eval(read("cpl_funding.js"));
  Array.from(win.document.querySelectorAll("script:not([src])"))
    .forEach(function (s) { win.eval(s.textContent); });
  return win;
}
function signIn(window) {
  window.CPL_SESSION = {
    get: function () { return { access_token: "header.payload.sig", email: "co@cccco.edu" }; },
    isFresh: function () { return true; },
    authHeaders: function () { return { apikey: "anon", Authorization: "Bearer header.payload.sig" }; }
  };
}

// ── 1. the classification ───────────────────────────────────────────────────
const win = pageDom();
const T = win.CPL_FUNDING_TAB;
const keys = T._textKeys();
const aud = {};
keys.forEach(function (k) { aud[k] = T._textAudience(k); });
const undeclared = keys.filter(function (k) { return aud[k] !== "public" && aud[k] !== "internal"; });
check("every key with an editor declares public or internal" + (undeclared.length ? " — undeclared: " + undeclared.join(", ") : ""),
  keys.length > 40 && undeclared.length === 0);
const want = function (k) {
  if (/^x_/.test(k) || /^mc_/.test(k) || k === "elig_intro") return "public";
  if (/^memo_/.test(k) || ["reading", "nc_rules", "college_intro", "accept_email"].indexOf(k) >= 0) return "internal";
  if (["faq", "about", "req_after", "timing_note"].indexOf(k) >= 0) return "public";
  return "unsorted";
};
const missorted = keys.filter(function (k) { return aud[k] !== want(k); });
check("each key sits where #4513 sorts it: x_*, elig_intro and mc_* public; reading, nc_rules, college_intro, " +
  "accept_email and memo_* internal; the four old keys public, pending their alias" +
  (missorted.length ? " — missorted: " + missorted.map(function (k) { return k + "=" + aud[k]; }).join(", ") : ""),
  missorted.length === 0);
const onPage = (html.match(/data-[fp]text="([a-z_0-9]+)"/g) || []).map(function (m) { return m.split('"')[1]; });
const pageEditorKeys = (editPage.match(/key: "([a-z_0-9]+)"/g) || []).map(function (m) { return m.split('"')[1]; });
const notPublic = onPage.concat(pageEditorKeys).filter(function (k) { return aud[k] !== "public"; });
check("every data-ftext and data-ptext key on the public page, and every passage its editor names, is declared public" +
  (notPublic.length ? " — not public: " + notPublic.join(", ") : ""),
  onPage.length >= 15 && pageEditorKeys.indexOf("elig_intro") >= 0 && pageEditorKeys.indexOf("x_faq") >= 0 && notPublic.length === 0);
const alias = T._textAlias();
check("the alias map for PR 3 is declared: faq, about, req_after and timing_note to their x_ copies, and no college_intro",
  JSON.stringify(alias) === JSON.stringify({ faq: "x_faq", about: "x_about", req_after: "x_req_note", timing_note: "x_timing_note" }) &&
  Object.keys(alias).every(function (k) { return aud[alias[k]] === "public"; }));

// ── 2. no public renderer reads an internal key ─────────────────────────────
{
  const doc = win.document;
  const internal = keys.filter(function (k) { return aud[k] === "internal"; });
  const text = {};
  internal.forEach(function (k, i) { text[k] = "Sentinel internal " + k + " zq" + i + "."; });
  text.faq = "Q: Sentinel tab faq question zqfaq?\n\nSentinel tab faq answer.";
  text.x_lede = "Sentinel public x_lede zqlede.";
  const before = JSON.parse(JSON.stringify(T._getShared() || {}));
  T._setShared(Object.assign({}, before, { text: Object.assign({}, before.text || {}, text) }));
  T.render();
  const page = doc.body.innerHTML;
  const leaked = internal.filter(function (k) { return page.indexOf(text[k]) >= 0; });
  check("the scan works: a sentinel in a public passage (x_lede) reaches the public page", page.indexOf("zqlede") >= 0);
  check("no internal key's words reach the public page" + (leaked.length ? " — leaked: " + leaked.join(", ") : ""),
    internal.length >= 10 && leaked.length === 0);
  check("the public FAQ reads x_faq, never the tab's faq", page.indexOf("zqfaq") < 0 &&
    /MAP/.test(doc.getElementById("faq-body").textContent));
  T._setShared(before);
  T.render();
}

// ── 3. the tab: one chip per editor, in the words its key earns ─────────────
{
  const { window } = freshDom();
  const doc = boot(window);
  const T2 = window.CPL_FUNDING_TAB;
  // A missing control fails its check below instead of ending the run.
  const tap = function (el) { if (el) click(window, el); };
  check("signed out, the tab shows no chip", !doc.querySelector("[data-audience]"));
  signIn(window);
  T2.render();
  const blocks = Array.from(doc.querySelectorAll("#cplFundingMount [data-textblock]"));
  const shown = blocks.map(function (b) { return b.getAttribute("data-textblock"); });
  const bad = blocks.filter(function (b) {
    const k = b.getAttribute("data-textblock");
    const chips = b.querySelectorAll("[data-audience]");
    if (chips.length !== 1) return true;
    const pub = T2._textShowsPublic(k);
    const link = b.querySelector("[data-textpreview]");
    return pub ? !(chips[0].textContent === "Shows on the public page" && link &&
        link.textContent === "Preview the public page" && link.getAttribute("href") === "#implementation-funding/public")
      : !(chips[0].textContent === "Internal only: colleges do not see this" && !link);
  }).map(function (b) { return b.getAttribute("data-textblock"); });
  check("every editor on the tab shows exactly one chip, in the words its key earns" + (bad.length ? " — wrong: " + bad.join(", ") : ""),
    blocks.length >= 30 && bad.length === 0);
  check("...across the tab's own passages, the explainer's, the page's copies and My CPL Funding's",
    ["about", "faq", "nc_rules", "x_lede", "x_faq", "x_about", "mc_intro", "elig_intro"].every(function (k) { return shown.indexOf(k) >= 0; }));
  const chipOf = function (k) { const c = doc.querySelector('[data-textblock="' + k + '"] [data-audience]'); return c ? c.getAttribute("data-audience") : null; };
  check("today the tab's FAQ is internal only (the page reads x_faq) and the page's FAQ shows on the public page",
    chipOf("faq") === "internal" && chipOf("x_faq") === "public");
  check("the tab's Introduction shows on the public page while the page's copy follows it",
    chipOf("about") === "public" && chipOf("x_about") === "public");
  check("the table's internal introduction is internal; the noncredit rules too", chipOf("college_intro") === "internal" && chipOf("nc_rules") === "internal");

  // The save receipt, on the published scenario.
  tap(doc.querySelector('[data-textedit="x_alloc"]'));
  check("the editor's name says where it shows",
    /^Edit Public explainer: .* \(shows on the public funding page\)$/.test((doc.querySelector('[data-textarea="x_alloc"]') || { getAttribute: function () { return ""; } }).getAttribute("aria-label")));
  check("on the published scenario, no not-published line", !doc.querySelector('[data-audnote="x_alloc"]'));
  const ta = doc.querySelector('[data-textarea="x_alloc"]');
  if (ta) ta.value = ta.value.replace("two adjustments", "two changes");
  tap(doc.querySelector('[data-textsave="x_alloc"]'));
  const rc = doc.querySelector('[data-textreceipt="x_alloc"]');
  check("after a save of a public key, the receipt reads: Saved. The public page shows this now.",
    !!rc && rc.textContent === "Saved. The public page shows this now.");
  tap(doc.querySelector('[data-textedit="nc_rules"]'));
  check("Edit clears the last receipt", !doc.querySelector("[data-textreceipt]"));
  const ta2 = doc.querySelector('[data-textarea="nc_rules"]');
  if (ta2) ta2.value = ta2.value + "\n\nAn added sentence.";
  tap(doc.querySelector('[data-textsave="nc_rules"]'));
  const rc2 = doc.querySelector('[data-textreceipt="nc_rules"]');
  check("after a save of an internal key, the receipt reads: Saved.", !!rc2 && rc2.textContent === "Saved.");

  // Saving the page's own Introduction ends the following: the tab's is internal then.
  tap(doc.querySelector('[data-textedit="x_about"]'));
  const ta3 = doc.querySelector('[data-textarea="x_about"]');
  if (ta3) ta3.value = "The page's own Introduction.";
  tap(doc.querySelector('[data-textsave="x_about"]'));
  check("once x_about is saved, the tab's Introduction is internal only", chipOf("about") === "internal");

  // A scenario that is not the published one.
  T2._newScenario();
  T2.render();
  tap(doc.querySelector('[data-textedit="x_alloc"]'));
  const note = doc.querySelector('[data-audnote="x_alloc"]');
  check("editing a public key in a scenario colleges do not see, the line above Save says so",
    !!note && note.textContent === "This scenario is not the one colleges see." &&
    !!(note.compareDocumentPosition(doc.querySelector('[data-textsave="x_alloc"]')) & 4));
  tap(doc.querySelector('[data-textcancel="x_alloc"]'));
  tap(doc.querySelector('[data-textedit="nc_rules"]'));
  check("...and an internal key carries no such line", !doc.querySelector('[data-audnote="nc_rules"]'));
  tap(doc.querySelector('[data-textcancel="nc_rules"]'));

  // Preview the public page opens the View control's Public page in place.
  tap(doc.querySelector('[data-textpreview="x_lede"]'));
  check("Preview the public page opens the tab's Public page", !doc.querySelector("[data-audience]") &&
    !!doc.querySelector('[data-viewmode="public"][aria-pressed="true"]'));
  check("the chip's style is injected by the tab's JS, in tokens, never a hex",
    !!doc.getElementById("cpl-funding-aud-css") && !/#[0-9a-f]{3,6}\b/i.test(doc.getElementById("cpl-funding-aud-css").textContent));
}

finish();
