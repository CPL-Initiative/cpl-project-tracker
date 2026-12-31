// cpl_letter.js: the letter that goes with a request for credit. A person copies it and sends it to the college.
//
// Sam, 2026-12-30, on the pages that ask a college for credit: "there's still no throughput to MAP where the exhibits are
// built". A request is saved for the CPL team; this gives whoever asked the words to hand the college, with the course, the
// credential, the colleges that already give the credit and the page that holds the evidence.
//
// COBI SENDS NOTHING (Sam, 2026-12-19: drafts only, a person presses send). The panel copies words; it opens no mail.
// THE VOICE is the Chancellor's Office's own (docs/reference/house_voice.md): the student is the subject, the faculty's
// authority is said outright, and one small ask comes last. No person is named: the sender signs it.
//
//   words(r)   { subject, body } for a request
//     r.college      the college asked                 r.code, r.title   its course
//     r.credentials  the credentials' names            r.elsewhere       colleges that give the credit today
//     r.confidence   0 to 100, or null                 r.evidence        the evidence page's address, or ""
//     r.page         the course's page on CPL Pathways
// Guarded by tests/cpl_letter.test.js.
(function () {
  "use strict";
  if (window.CPL_LETTER) return;

  function list(names) {
    return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }
  function course(r) { return r.code + (r.title ? ", " + r.title + "," : ""); }
  function elsewhere(names) {
    var few = names.slice(0, 3);
    if (!names.length) return "";
    if (names.length === 1) return names[0] + " gives this credit today.";
    if (names.length <= 3) return list(few) + " give this credit today.";
    return names.length + " colleges give this credit today, among them " + list(few) + ".";
  }
  function words(r) {
    var held = r.credentials || [], P = [], others = elsewhere((r.elsewhere || []).filter(function (c) { return c !== r.college; }));
    P.push("Dear CPL Coordinator,");
    P.push("Students who hold " + (held.length > 1 ? "any of these credentials could earn credit for " : held[0] + " could earn credit for ") + course(r) + " at " + r.college +
      (held.length > 1 ? ": " + list(held) + "." : ".") + (others ? " " + others : ""));
    if (r.evidence) P.push("The page below sets each skill of the credential beside the course’s own outcomes" +
      (r.confidence == null ? "" : ", with a confidence of " + r.confidence + " out of 100") + ", and drafts the exhibit for the MAP platform.\n" + r.evidence);
    else if (r.page) P.push("The course and the credential are on this page.\n" + r.page);
    P.push("The decision belongs to your discipline faculty, who know the course and its students. Could they read this and tell us whether the credit fits?");
    P.push("With thanks,");
    return { subject: "Credit for " + (held.length > 1 ? held.length + " credentials" : held[0]) + " in " + r.code, body: P.join("\n\n") };
  }

  window.CPL_LETTER = { words: words };
})();
