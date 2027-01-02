// cpl_letter.js: the letter that goes with a request for credit, for a person to copy or to open in their own email.
//
// Sam, 2026-12-30, on the pages that ask a college for credit: "there's still no throughput to MAP where the exhibits are
// built". A request is saved for the CPL team. This gives whoever asked the words to hand the college: the course, the
// credential, the colleges that already give the credit, and the page that holds the evidence and the exhibit's draft.
//
// COBI SENDS NOTHING (Sam, 2026-12-19: drafts only, a person presses send). The box holds words a person may edit; one
// control copies them and the other opens the person's own mail program with them. Nothing is stored and nothing is read here.
// THE VOICE is the Chancellor's Office's own (docs/reference/house_voice.md): the student is the subject, the faculty's
// authority is said outright, and one small ask comes last. No person is named: the sender signs it.
//
//   words(r)        { subject, body }
//     r.college       the college asked
//     r.code, r.title its course; both may be empty
//     r.credentials   [{ name, at: [colleges that give the credit today], here: the college's own courses with it }], at least one
//     r.evidence      { url, compared, confidence (0 to 100, or null), draft (true where the page drafts the exhibit), adopt (true
//                     where MAP holds one already, which the page offers instead) }, or null
//     r.page          the course's page, said only where there is no evidence page
//   node(r, contact)  the letter as a reader sees it. contact: { email }, email "" where none is on file; null, not read.
// Opened by cpl_pathways_sent.js and library/adopt/evidence.js. Guarded by tests/cpl_letter.test.js.
(function () {
  "use strict";
  if (window.CPL_LETTER) return;

  var FEW = 3, made = 0;
  function list(names) { return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1]; }
  function unique(names) { return names.filter(function (n, i) { return n && names.indexOf(n) === i; }); }

  /* ── The words ── */
  function already(r) { return ours(r) + others(r); }
  function ours(r) { var h = r.credentials; return h.length === 1 && h[0].here ? " " + r.college + " gives credit for it today in " + h[0].here + "." : ""; }
  function others(r) {
    var held = r.credentials, at = held.map(function (c) { return unique(c.at || []).filter(function (n) { return n !== r.college; }); });
    if (held.length > 1) return at.every(function (a) { return a.length; }) ? " Each already earns credit at another California community college." : "";
    if (!at[0].length) return "";
    return " It already earns credit at " + (at[0].length > FEW ? at[0].length + " colleges, among them " : "") + list(at[0].slice(0, FEW)) + ".";
  }
  function read(r) {
    var e = r.evidence;
    if (!e) return r.page ? "The course, its pathway and the credit it could give are on this page.\n" + r.page : "";
    return "The page below " + (e.compared ? "compares the two, skill area by skill area" + (e.confidence == null ? "" : ", with an overall confidence of " + e.confidence + " out of 100") : "sets the two side by side") +
      (e.draft ? (e.compared ? "," : "") + (e.adopt ? " and links the exhibit the MAP platform already holds" : " and drafts the exhibit for the MAP platform") : "") + ".\n" + e.url;
  }
  function words(r) {
    var held = r.credentials, one = held.length === 1, course = r.code ? " for " + r.code + (r.title ? ", " + r.title + "," : "") : "";
    return {
      subject: "Credit for " + (one ? held[0].name : held.length + " credentials") + (r.code ? " in " + r.code : ""),
      body: ["Dear CPL Coordinator,",
        "Students who hold " + (one ? "the credential " + held[0].name : "any of these credentials") + " could earn credit" + course + " at " + r.college +
          (one ? "." : ": " + list(held.map(function (c) { return c.name; })) + ".") + already(r),
        read(r),
        "The decision belongs to your discipline faculty, who know the course and its students. Would you share this with them and let me know what they decide?",
        "With thanks,"].filter(Boolean).join("\n\n")
    };
  }

  /* ── The letter on a page ── */
  var CSS = [
    ".cpllt { display:grid; gap:12px; min-width:0; }",
    ".cpllt dl { display:grid; grid-template-columns:max-content minmax(0, 1fr); gap:4px 16px; margin:0; }",
    ".cpllt dt { color: var(--text-muted, var(--muted)); }",
    ".cpllt dd { margin:0; color: var(--text-strong, var(--ink)); overflow-wrap:anywhere; }",
    ".cpllt label { display:block; font-weight:600; color: var(--text-strong, var(--heading)); }",
    ".cpllt textarea { display:block; box-sizing:border-box; width:100%; min-width:0; min-height:22rem; margin:5px 0 0; padding:12px 14px; font:inherit; line-height:1.5; resize:vertical;",
    "  color: var(--text-strong, var(--ink)); background: var(--surface-opaque, var(--surface)); border:1px solid var(--text-muted, var(--muted)); border-radius:8px; }",
    ".cpllt-acts { display:flex; flex-wrap:wrap; align-items:center; gap:10px 22px; margin:0; }",
    ".cpllt-copy { min-height:46px; padding:12px 22px; border:0; border-radius:8px; font:inherit; font-weight:700; line-height:1.35; cursor:pointer;",
    "  color: var(--on-seal-blue, var(--surface)); background: var(--seal-blue, var(--link-mark, var(--link))); }",
    ".cpllt-copy:hover { background: var(--lib-primary-hover, var(--seal-blue, var(--link-mark, var(--link)))); }",
    ".cpllt a.cpllt-word { display:inline-block; min-height:24px; font-weight:600; color: var(--link-text, var(--accent-link, var(--link))); text-decoration:none; text-underline-offset:3px; }",
    ".cpllt a.cpllt-word:hover, .cpllt a.cpllt-word:focus-visible { text-decoration:underline; }",
    ".cpllt :is(a, button, textarea):focus-visible { outline:2px solid var(--focus-ring, var(--accent)); outline-offset:2px; }"
  ].join("\n");
  function css() {
    if (document.getElementById("cpllt-css")) return;
    var s = document.createElement("style"); s.id = "cpllt-css"; s.textContent = CSS; document.head.appendChild(s);
  }
  function el(tag, cls, words) { var n = document.createElement(tag); if (cls) n.className = cls; if (words != null) n.textContent = words; return n; }
  // A college's cell may name several coordinators, a comma and a line break between them (19 of 104 colleges do, 2026-12-30).
  // Each valid address is kept, once.
  function addresses(cell) {
    return String(cell || "").split(/[\s,;<>]+/).filter(function (a, i, all) { return /^[^@]+@[^@]+\.[^@]+$/.test(a) && all.indexOf(a) === i; });
  }
  function address(emails, subject, body) {
    return "mailto:" + emails.map(function (e) { return encodeURIComponent(e).replace("%40", "@"); }).join(",") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body.replace(/\r?\n/g, "\r\n"));
  }
  function node(r, contact) {
    css();
    var w = words(r), emails = addresses(contact && contact.email), id = "cpllt-" + ++made, box = el("div", "cpllt"), dl = el("dl"), to = el("dd"), label = el("label", null, "Letter"), area = el("textarea"),
      acts = el("p", "cpllt-acts"), copy = el("button", "cpllt-copy", "Copy letter"), mail = el("a", "cpllt-word", "Open in email"), note = el("span");
    to.textContent = "CPL coordinator" + (emails.length > 1 ? "s" : "") + " at " + r.college + (emails.length ? ", " + emails.join(", ") : contact ? ". No email on file." : ". The contact did not load.");
    [el("dt", null, "To"), to, el("dt", null, "Subject"), el("dd", null, w.subject)].forEach(function (n) { dl.appendChild(n); });
    label.htmlFor = area.id = id; area.value = w.body; area.setSelectionRange(0, 0); area.rows = 16; area.spellcheck = true;
    copy.type = "button"; note.setAttribute("role", "status");
    function follow() { mail.href = address(emails, w.subject, area.value); note.textContent = ""; }
    area.addEventListener("input", follow); follow();
    copy.addEventListener("click", function () {
      function no() { area.focus(); area.select(); note.textContent = "Copy did not work. The letter is selected."; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(area.value).then(function () { note.textContent = "Letter copied"; }, no); else no();
    });
    [copy, mail, note].forEach(function (n) { acts.appendChild(n); });
    [dl, label, area, acts].forEach(function (n) { box.appendChild(n); });
    return box;
  }

  window.CPL_LETTER = { words: words, node: node };
})();
