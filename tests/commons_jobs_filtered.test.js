// A count opens the job it counts. Wave 2 PR 7: the Subjects scan findings count opens #commons/lists/subjects.
// Run from repo root: `npm test` (or `node tests/commons_jobs_filtered.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const SRC = fs.readFileSync("commons.js", "utf8");
const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/", runScripts: "dangerously" });
const s = dom.window.document.createElement("script"); s.textContent = SRC; dom.window.document.body.appendChild(s);
const root = dom.window.document.getElementById("commons-root");
const item = (ref, n, words) => ({ ref: ref, n: n, words: words, open: "#x/" + n });
dom.window.CPL_COMMONS.render(root, { schema: 1, rows: [], queue: { reasons: [
  { key: "no_procedure", items: [item("course", 1, "a"), item("cr", 2, "b"), item("course", 3, "c"), item("subjects", 4, "d")] },
  { key: "unsure", items: [item("exhibit", 5, "e"), item("course", 6, "f"), item("cr", 7, "g"), item("subjects", 8, "h"), item("requirements", 9, "i")] },
  { key: "reaches", items: [] }, { key: "keep_call", items: [] }], carried: [item("requirements", 10, "j"), item("course", 11, "k")] } });
const order = (key) => Array.from(root.querySelectorAll('.cmn-reason[data-reason="' + key + '"] li a, .cmn-reason[data-reason="' + key + '"] li button')).map(txt);
check("(1) ⭐ a card's items run subjects, courses, exhibits, credit recommendations, programs", order("unsure").join(",") === "8,6,5,7,9", order("unsure").join(","));
check("(1) inside one reference the status file's order stands", order("no_procedure").join(",") === "4,1,3,2", order("no_procedure").join(","));
check("(1) the items are numbered steps", root.querySelectorAll('.cmn-reason[data-reason="unsure"] ol.cmn-steps > li').length === 5);
check("(1) the queue says the order it follows", /in the order the work goes: subjects, then courses, exhibits, credit recommendations and programs/.test(txt(root.querySelector(".cmn-queue"))));
const carried = Array.from(root.querySelectorAll(".cmn-carried li a, .cmn-carried li button")).map(txt);
check("(1) the routines' list follows the same order", carried.join(",") === "11,10", carried.join(","));

const BUILD = fs.readFileSync("kb/_build_commons_status.py", "utf8");
check("(2) the builder writes the Subjects list address", /tab = "#commons\/lists\/subjects"/.test(BUILD));
check("(2) the builder no longer emits #canonical-subj4", !/#canonical-subj4/.test(BUILD) || /OPEN_BEFORE/.test(BUILD));
check("(5) ⭐ no TOP disagreement waits on a person", !/"words": "TOP and discipline disagreements"/.test(BUILD));

const PG = fs.readFileSync(".github/workflows/pages.yml", "utf8");
const AL = fs.readFileSync(".github/pages_allowlist.txt", "utf8");
check("(4) ⭐ the Pages allowlist publishes the daily scan, and the rest of kb/csr_out stays withheld",
  /^publish kb\/csr_out\/latest\.json$/m.test(AL) && !/^publish kb\/csr_out$/m.test(AL) && /^withhold kb\/\*_out$/m.test(AL));
check("(4) the deploy fails if it goes missing", /"_site\/kb\/csr_out\/latest\.json"/.test(PG));
check("(4) the retired CSR scripts are not published", !/^publish canonical_subj4\.js$/m.test(AL) && !/^publish csr_local_subjects\.js$/m.test(AL));
check("(2) the builder aliases the old scan open for history", /#canonical-subj4\/list\/scan/.test(BUILD) && /OPEN_BEFORE/.test(BUILD));
check("(2) tabs.js rewrites a CSR bookmark", /redirectCsr/.test(fs.readFileSync("tabs.js", "utf8")) && /commons\/lists\/subjects/.test(fs.readFileSync("tabs.js", "utf8")));
check("(2) neither HTML still carries the CSR tab", ["index.html", "CPL_Dashboard.html"].every(function (f) { return fs.readFileSync(f, "utf8").indexOf('data-tab="canonical-subj4"') < 0; }));
check("(2) nav_groups.js no longer lists the CSR tab", fs.readFileSync("nav_groups.js", "utf8").indexOf("canonical-subj4") < 0);
check("(2) quickstart.js no longer routes to canonical-subj4", fs.readFileSync("quickstart.js", "utf8").indexOf("canonical-subj4") < 0);
check("(2) the Subjects adapter still writes CSR's key", /_CANON_SUBJ4::/.test(fs.readFileSync("commons_canonical_lists.js", "utf8")) && /canonical_subj4_notes/.test(fs.readFileSync("commons_canonical_lists.js", "utf8")));
check("(2) the seed file the daily sync writes is still in the tree", fs.existsSync("kb/discipline_canonical_subj4.json"));
check("(2) the daily scan file the Courses List reads is still published", /^publish kb\/csr_out\/latest\.json$/m.test(AL));
check("(2) a11y.config.js no longer measures the retired CSR routes", fs.readFileSync("a11y.config.js", "utf8").indexOf("canonical-subj4") < 0);
check("(2) the click-through rules no longer name a CSR List filter", fs.readFileSync("scripts/commons_clickthrough.json", "utf8").indexOf("canonical-subj4") < 0);
check("(2) the Commons front page links the Subjects list", fs.readFileSync("commons_front.js", "utf8").indexOf("#commons/lists/subjects") >= 0);

let pass = 0;
results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + why)); if (ok) pass++; });
console.log("\n" + pass + "/" + results.length + " checks passed");
process.exit(pass === results.length && results.length > 0 ? 0 : 1);
