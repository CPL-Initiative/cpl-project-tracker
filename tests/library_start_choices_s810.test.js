// The Library's Start, after Sam's demo of 2026-12-15 (Module 3.3 - Counseling Faculty):
//   - a dropped file has one road, a document to draft from: no File it as is (it opened a form that asked for a link),
//     (the link field stays until the lane's upload-only step 4 rewrites the tests that file by link);
//   - Keep the document's words as written and Include a quiz are asked at Start, beside Can it go in the Public
//     Library?, and go on the record's brief;
//   - Start's box folds once the piece is saved, and opening it closes the sidebar of the piece open before;
//   - Made for offers All colleges (`colleges`, no name) and A specific college (`college`), and the migration allows it.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const src = read("library.js");
let pass = 0, total = 0;
function check(name, cond, why) {
  total++; if (cond) { pass++; console.log("ok   " + name); } else console.log("FAIL " + name + (why ? "  [" + why + "]" : ""));
}
check("File it as is is offered only for a pasted link", src.indexOf("(pk.link ? '<fieldset class=\"lib-uses\">") >= 0);

check("a picked file is always a document to draft from", src.indexOf('state.use = !pick.link ? "background"') >= 0);
// The sidebar mock (Sam, 2026-12-15, "build it as mocked"): every choice moved from Start into the new piece's sidebar.
check("Start asks no quiz, words or public question; the sidebar does", !/startFlagsHtml\(\)/.test(src) && /function draftSettings\(r\)/.test(src) &&
  /id="dn-pubq-/.test(src) && /id="dn-asis-/.test(src));
check("the quiz is one choice of three: keep the document's, write a new one, none", /"dn-quizkeep-", "Keep the document's quiz"/.test(src) &&
  /"dn-quiz-", "Write a new quiz"/.test(src) && /"dn-quiznone-", "No quiz"/.test(src));
check("Based on lists the Library's pieces, templates first", /id="dn-based-/.test(src) && /pieceLabels\(\)\.filter/.test(src));
check("every call to the drafting function sends quiz_keep and based_on", (src.match(/quiz_keep: !!flags\.quiz_keep, based_on: flags\.based_on \|\| null/g) || []).length === 2);
check("Make the draft saves the choices on the record, then drafts", /function saveSettingsThenDraft\(id\)/.test(src) && /classList\.contains\("lib-sbform"\)\) saveSettingsThenDraft/.test(src));
check("Start drafts nothing: it opens the sidebar at the choices", /Set its choices here, then press Make the draft\./.test(src) && !/return draftNow\(id, by, "Requested: "/.test(src));
check("a published piece's way in is Edit this page, a filled button", /var REDRAFT = "Edit this page";/.test(src) && /next\.push\(reviseBtn\(r\), editPublicWord\(r\)\);/.test(src));
// Since Sam's ask of 2026-12-15 ("rename the Draft button to Revise") one function words the button: a new piece that
// holds a draft reads Revise, a first draft Make the draft, a published piece's revision Revise the draft.
check("a revision's button reads Revise the draft", /var REVISE_DRAFT = "Revise the draft";/.test(src) &&
  /function draftWord\(r\) \{ return isNewPiece\(r\) \? \(hasDraft\(r\) \? REVISE : MAKE_DRAFT\) : REVISE_DRAFT; \}/.test(src));
check("savedFlags still reads them from the brief", /b\.quiz === true/.test(src) && /b\.as_written === true/.test(src));
check("Start's box folds after the save", /state\.boxOpen = false;\n\s+var held = state\.pics\.ls;/.test(src));
check("opening Start closes the open sidebar", /if \(e\.target\.open && \(state\.bar \|\| state\.guide\)\) \{ closeBar\(\);/.test(src));
check("while its draft runs, the card says the choices in words", /lib-flagwords/.test(src));
const kinds = eval("(" + /var FOR_KIND = (\{[^}]*\});/.exec(src)[1] + ")");
check("Made for reads All colleges and A specific college", kinds.colleges === "All colleges" && kinds.college === "A specific college", JSON.stringify(kinds));
check("All colleges asks for no name", /kind && kind !== "colleges"/.test(src));
const mig = read("kb/migrations/2026-12-15_s810_library_for_kind_colleges.sql");
check("the migration allows colleges and writes no rows", /for_kind in \('colleges', 'college'/.test(mig) && !/\b(insert|update|delete)\b/i.test(mig.replace(/^--.*$/gm, "")));
check("the rollback refuses while a record is made for all colleges",
  /for_kind = 'colleges'/.test(read("kb/migrations/2026-12-15_s810_library_for_kind_colleges_rollback.sql")));
console.log(pass + "/" + total + " checks passed");
process.exit(pass === total ? 0 : 1);
