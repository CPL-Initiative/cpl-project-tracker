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
check("Start asks the two choices beside the public question", /startLockHtml\(\) \+ startFlagsHtml\(\)/.test(src)
  && /id="lsf-asis"/.test(src) && /id="lsf-quiz"/.test(src));
check("the brief carries quiz and as_written", /brief = \{ say: f\.say, requested_by: f\.by, requested_on: today\(\), quiz: flags\.quiz, as_written: flags\.as_written \}/.test(src));
check("the draft Start begins uses them", /state\.reqFlags\[id\] = flags;/.test(src));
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
