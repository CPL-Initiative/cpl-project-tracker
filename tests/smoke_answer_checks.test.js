// chatbox/smoke_test.sh, modes 7q and 7t: right answers pass and wrong ones still fail (S881).
//
// Both checks went out of date while Sierra's answers were right. 7q banned any unit total for
// El Camino's Welding program, which had no complete record when it was written; the record has
// since passed the checks and prints 26 to 28 units. 7t wanted Cerritos's CPL figure (38)
// standing alone, and the answer read "34–38 units", the degree's whole printed range, all of
// which CPL meets. This test runs the two modes' own lines from the file in bash, with curl
// replaced by a stub, so the file cannot drift from what is tested.
//
// Windows: needs bash (Git Bash). Run: node tests/smoke_answer_checks.test.js
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const FILE = path.join(__dirname, "..", "chatbox", "smoke_test.sh");
const SMOKE = fs.readFileSync(FILE, "utf8");
const results = [];
const check = (name, cond, msg) => results.push([!!cond, name + (cond ? "" : " — " + String(msg || "").slice(0, 400))]);

const helpers = SMOKE.slice(0, SMOKE.indexOf('\nrun "1 general"'));
const q = SMOKE.slice(SMOKE.indexOf("# ── MODE 7q:"), SMOKE.indexOf("# ── MODE 7t:"));
const t = SMOKE.slice(SMOKE.indexOf("# ── MODE 7t:"), SMOKE.indexOf("# Who the CPL Initiative serves"));
check("both modes are in the file", helpers.length > 1000 && /run "7q /.test(q) && /run "7t /.test(t));

// The stub answers the chat with ANSWER, the Mt. SAC read with its record, the El Camino read with ROWS
// and the Cerritos read with the figure the page's data file carries.
function run(section, answer, rows, figure) {
  const script = helpers + `
curl() {
  case "$*" in
    *control_number=eq.08086*) printf '[{"control_number":"08086","catalog_year":"2026-2027"}]' ;;
    *El%20Camino*) printf '%s' "$ROWS" ;;
    *control_number=eq.42158*) printf '[{"up_to":"%s","build":"x"}]' "$EXPECT_UP_TO" ;;
    *) printf 'event: text\\ndata: %s\\n\\n' "$SSE" ;;
  esac
}
sleep() { :; }
${figure ? section.replace('EXPECT_UP_TO="${EXPECT_FIGURE%% *}"', `EXPECT_FIGURE="${figure}"\nEXPECT_UP_TO="\${EXPECT_FIGURE%% *}"`) : section}
echo "RESULT $fail"`;
  const r = spawnSync("bash", ["-c", script, FILE], { encoding: "utf8",
    env: Object.assign({}, process.env, { SMOKE_MODES: "", SMOKE_ANSWER_CHECKS: "fail", ROWS: rows || "[]", SSE: JSON.stringify({ text: answer }) }) });
  const m = /RESULT (\d+)/.exec(r.stdout || "");
  return { fail: m ? +m[1] : -1, out: (r.stdout || "") + (r.stderr || "") };
}
const passes = (name, r) => check(name, r.fail === 0, r.out.split("\n").filter((l) => /::error|rror:/.test(l)).join(" | "));
const fails = (name, r) => check(name, r.fail === 1, "it passed");

/* ── 7q: El Camino's two Welding records, as they stand on file ────────────── */
const rowOf = (n, degree, ge) => ({ control_number: n, total_min: 26, total_max: 28, record: {
  program: { degree_total: { min: degree, max: degree }, ge_units: { min: ge, max: ge } }, blocks: [{ stated: { min: 12, max: 12 } }] } });
const ROWS = JSON.stringify([rowOf("19881", null, null), rowOf("02506", 60, 24)]);
const WELD = "El Camino College's Welding certificate asks for WELD 101 Introduction to Welding Processes and WELD 105. ";
passes("7q the catalog's own range passes", run(q, WELD + "**Total: 26–28 units**, as the 2026-2027 catalog prints it.", ROWS));
passes("7q …so does \"26 to 28 units total\", and the degree's 60", run(q, WELD + "That is 26 to 28 units total; the A.S. degree is 60 units in total.", ROWS));
passes("7q an answer that states no total passes, record or none", run(q, WELD + "WELD 101 is 4 units.", "[]"));
fails("7q ⭐ a total no record prints still fails", run(q, WELD + "Altogether, 43 units total.", ROWS));
fails("7q ⭐ the degree's 24 general education units are not its total (COBIx on #6129)", run(q, WELD + "That is 24 units total.", ROWS));
fails("7q ⭐ …nor is one block's 12", run(q, WELD + "Total: 12 units.", ROWS));
fails("7q ⭐ with no complete record any total fails, as before", run(q, WELD + "The list totals 26 units.", "[]"));
fails("7q a records read that did not come back is never a pass", run(q, WELD + "Total: 26 units.", '{"code":"57014"}'));

/* ── 7t: the figure alone, or the whole range where CPL meets the whole degree ── */
const IW = "A learner can clear IWAP 40.07 and IWAP 41.06 through CPL, ";
passes("7t the figure alone passes", run(t, IW + "up to 38 units.", "", "38.0 34"));
passes("7t the degree's whole range passes where the figure is its top", run(t, IW + "covering the degree's 34–38 units.", "", "38.0 34"));
passes("7t …written with \"to\" as well", run(t, IW + "which is 34 to 38 units.", "", "38.0 34"));
fails("7t ⭐ the range fails where CPL meets only part of it", run(t, IW + "in a degree of 34–38 units.", "", "38.0"));
fails("7t another range ending on the figure fails", run(t, IW + "about 12–38 units.", "", "38.0 34"));
fails("7t a longer number fails", run(t, IW + "up to 138 units.", "", "38.0 34"));
const live = run(t, IW + "up to 1 units.");
check("7t the file reads its figure from the page's data", /up to \d+(\.\d+)? units, as the page shows/.test(live.out), live.out.slice(-400));

let bad = 0;
for (const [ok, name] of results) { console.log(`${ok ? "PASS" : "FAIL"}  ${name}`); if (!ok) bad++; }
console.log(`\n${results.length - bad}/${results.length} checks passed`);
process.exit(bad ? 1 : 0);
