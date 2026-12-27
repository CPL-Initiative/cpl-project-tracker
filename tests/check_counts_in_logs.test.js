/* A pull request's fast run holds each picked test to its recorded check count, as the full run on main does.
 * #5560 removed a page's check, kept the count, passed every run of its own and turned main red (#5564).
 * Run: node tests/check_counts_in_logs.test.js */
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
const ROOT = path.join(__dirname, ".."), TOOL = path.join(ROOT, "scripts/check_counts_in_logs.js");
let pass = 0, fail = 0;
function check(name, ok, detail) { if (ok) { pass++; console.log("PASS " + name); } else { fail++; console.log("FAIL " + name + (detail === undefined ? "" : "  " + JSON.stringify(detail).slice(0, 300))); } }

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "counts-"));
const put = (name, text) => fs.writeFileSync(path.join(dir, name), text);
put("ledger.json", JSON.stringify({ files: { "kept.test.js": 3, "fell.test.js": 19, "silent.test.js": 4, "grew.test.js": 2, "free.test.js": null, "gone.test.js": 5 } }));
put("kept.test.js.log", "PASS a\nPASS b\nPASS c\n3/3 checks passed\n");
put("fell.test.js.log", "PASS a\n18/18 checks passed\n");
put("silent.test.js.log", "done\n");
put("grew.test.js.log", "7/7 checks passed\n");
put("free.test.js.log", "1/1 checks passed\n");
put("new.test.js.log", "5/5 checks passed\n");
const run = (names) => { put("list.txt", names.map((n) => "tests/" + n).join("\n") + "\n"); return spawnSync("node", [TOOL, dir, path.join(dir, "list.txt"), path.join(dir, "ledger.json")], { encoding: "utf8" }); };

let r = run(["kept.test.js", "grew.test.js", "free.test.js", "new.test.js"]);
check("a test at its count, one that grew, one with no count kept and a new one all pass", r.status === 0 && /4 jsdom file\(s\) held/.test(r.stdout), r.stdout);
r = run(["kept.test.js", "fell.test.js"]);
check("⭐ a test that passes with fewer checks than its recorded count fails the run", r.status === 1 && /fell\.test\.js ran 18 checks and its recorded count is 19/.test(r.stdout), r.stdout);
check("…and the line says what to do when the check left on purpose", /lower the count in tests\/check_floor\.json and name it/.test(r.stdout), r.stdout);
check("…and a test at its count is not named", !/kept\.test\.js/.test(r.stdout), r.stdout);
r = run(["silent.test.js"]);
check("a test that stops printing its count fails too", r.status === 1 && /silent\.test\.js printed no readable check count/.test(r.stdout), r.stdout);
r = run(["gone.test.js"]);
check("a test with no log is the step before's to report", r.status === 0, r.stdout);
r = spawnSync("node", [TOOL, dir], { encoding: "utf8" });
check("a call with no list says how it is used", r.status === 2 && /usage/.test(r.stderr), r.stderr);

const yml = fs.readFileSync(path.join(ROOT, ".github/workflows/js-tests.yml"), "utf8");
const step = yml.slice(yml.indexOf("- name: The selected jsdom tests")); const own = step.slice(0, step.indexOf("\n      - name:", 10));
check("⭐ the fast run's own step asks for the counts, after the tests and from the same logs", /node scripts\/check_counts_in_logs\.js "\$RUNNER_TEMP" "\$RUNNER_TEMP\/js\.txt"/.test(own) && own.indexOf("check_counts_in_logs") > own.indexOf("xargs"), own.slice(0, 200));

console.log("\n" + pass + "/" + (pass + fail) + " checks passed");
process.exit(fail ? 1 : 0);
