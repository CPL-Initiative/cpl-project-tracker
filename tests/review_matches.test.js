// The comparison beside each credential in Worth a faculty review (library/adopt/review_matches.json, 2026-12-31): the
// issuer's skills against the outcomes of the common courses that fit, each scored 0 to 100. kb/_build_review_matches.py
// builds it from what COBI read, one file a credential in kb/reference/review_matches/.
//
// A faculty member acts on these rows, so this guards what they rely on:
//   - the committed file is what the inputs say (the builder's --check);
//   - every outcome stands word for word in the committed outline read it names, for every college counted, read here
//     without the builder's code;
//   - every skill quoted is one of the issuer's lines. The skills file is read first; where it does not hold them yet (the
//     skills land on their own branch), the input's own copy is, with the commit it was read at;
//   - a match is the mean of its rows, a score under 100 says what is left out, and a row no skill covers scores 0;
//   - a wrong word, a made-up skill, a bare low score or an unearned score stops the build.
// A credential that a college adopts leaves the list overnight, so a key may be a row that has left since it was read.
// Run from repo root: node tests/review_matches.test.js
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const results = [];
function check(name, bad) {      // bad: false, or a list of what is wrong
  const wrong = Array.isArray(bad) ? bad : (bad ? [String(bad)] : []);
  results.push([name + (wrong.length ? ": " + wrong.slice(0, 3).join(" | ") : ""), !wrong.length]);
}
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const ws = (t) => String(t || "").replace(/\s+/g, " ").trim();
const fold = (x) => String(x || "").toLowerCase().replace(/&/g, "and").replace(/[®™©]/g, "").replace(/[^a-z0-9+#]+/g, " ").trim().replace(/\s+/g, " ");

const FILE = "library/adopt/review_matches.json";
const DIR = "kb/reference/review_matches";
const doc = read(FILE), text = fs.readFileSync(FILE, "utf8");
const review = new Set(read("library/adopt/adopt_data.json").review.map((r) => r.k));
const filed = read("library/adopt/credential_skills.json").skills;
const inputs = {};
fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).forEach((f) => { const d = read(path.join(DIR, f)); inputs[d.k] = d; });
const matches = Object.entries(doc.matches);
const courses = matches.flatMap(([k, m]) => m.courses.map((c) => ({ k, m, c, name: (inputs[k] || {}).credential + ", " + c.id })));
const rows = courses.flatMap((x) => x.c.rows.map((r) => Object.assign({ r }, x)));

// 1. Built from the inputs.
const run = spawnSync("python3", ["kb/_build_review_matches.py", "--check"], { encoding: "utf8" });
check("the committed file is what the inputs say (--check)", run.status !== 0 && (run.stdout + run.stderr).slice(-300));
check("the shape the page reads", doc.schema !== 1 || !doc.scale["0"] || !doc.scale["100"] || !Array.isArray(doc.colleges) || !matches.length);

// 2. Every credential accounted for.
check("every key is a review row, or one that has left the list since it was read",
  matches.map(([k]) => k).filter((k) => !review.has(k) && !inputs[k]));
check("no credential is both compared and waiting", Object.keys(doc.waiting).filter((k) => doc.matches[k]));
check("a waiting credential says why, in a sentence", Object.entries(doc.waiting).filter(([, why]) => !/^[A-Z].{15,}\.$/.test(why)).map(([k]) => k));
check("every input says who read it, and when", Object.values(inputs).filter((d) => !/^\d{4}-\d\d-\d\d$/.test(d.read_on) || !/no person has checked it yet/.test(d.read_by)).map((d) => d.credential));

// 3. The words. The outline reads are opened here, apart from the builder.
const reads = {};
function said(ask) {
  if (!reads[ask.read]) {
    reads[ask.read] = {};
    read(ask.read).rows.forEach((r) => {
      const lines = [r.outcomes, r.objectives].concat((r.groups || []).map((g) => g.outcomes)).flatMap((x) => x || []).map(ws).join(" ");
      reads[ask.read][r.code] = (reads[ask.read][r.code] || "") + " " + lines;
    });
  }
  return reads[ask.read][ask.printed_code || ask.code] || "";
}
const misquoted = [], unnamed = [];
rows.forEach(({ k, c, r, name }) => {
  // two courses of one credential can quote the same sentence, so the course is found by all its rows
  const item = inputs[k].courses.find((x) => x.rows.length === c.rows.length && x.rows.every((y) => c.rows.some((q) => q[0] === ws(y.says))));
  const row = item && item.rows.find((y) => ws(y.says) === r[0]);
  if (!row) { misquoted.push(name + ": " + r[0]); return; }
  row.asked_by.forEach((a) => { if (!said(a).includes(ws(a.says))) misquoted.push(a.college + " " + a.code + ": " + a.says); });
  if (!ws(row.asked_by[0].says).includes(r[0])) misquoted.push(name + ": " + r[0]);
  if (r[1] !== row.asked_by[0].college + ", " + row.asked_by[0].code) unnamed.push(name + ": " + r[1]);
});
check("every outcome stands word for word in the outline read it names, for every college counted", misquoted);
check("every outcome names the college and course whose words it is", unnamed);
check("every skill shown is the issuer's, word for word", matches.flatMap(([k, m]) => {
  const d = inputs[k], e = filed[fold(d.issuer) + "|" + fold(d.credential)];
  const theirs = new Set((e ? e.s.map((s) => s[0]) : []).concat(d.skills.map((s) => s[0])));
  return m.skills.filter((s) => !theirs.has(s[0])).map((s) => d.credential + ": " + s[0]);
}));

// 4. The arithmetic.
check("a match is the mean of its rows' scores", courses.filter(({ c }) => c.match !== Math.round(c.rows.reduce((n, r) => n + r[3], 0) / c.rows.length)).map((x) => x.name));
check("a score is a whole number from 0 to 100", rows.filter(({ r }) => !Number.isInteger(r[3]) || r[3] < 0 || r[3] > 100).map((x) => x.name));
check("a score under 100 says what is left out", rows.filter(({ r }) => r[3] < 100 && !/^[A-Z].{15,}\.$/.test(r[5])).map((x) => x.name + ": " + x.r[5]));
check("a row no skill covers scores 0, and a row that scores 0 names no skill", rows.filter(({ r }) => (r[4].length > 0) !== (r[3] > 0)).map((x) => x.name + ": " + x.r[0]));
check("every skill a row points at is on the credential's list", rows.filter(({ m, r }) => r[4].some((i) => !m.skills[i])).map((x) => x.name));
check("one to three courses a credential, strongest first", matches.filter(([, m]) => !m.courses.length || m.courses.length > 3 || m.courses.some((c, i) => i && c.match > m.courses[i - 1].match)).map(([k]) => inputs[k].credential));
check("no outcome counts more colleges than have an outline on file, nor more of those than are members",
  rows.filter(({ c, r }) => r[2] < 0 || r[2] > c.on_file || c.on_file > new Set(c.at.map((a) => a[0])).size).map((x) => x.name + ": " + x.r[0]));

// 5. The colleges and the text.
check("every member college is on the list, by its own name", courses.filter(({ c }) => !c.at.length || c.at.some((a) => !doc.colleges[a[0]] || !a[1])).map((x) => x.name)
  .concat(doc.colleges.filter((n) => /[\u00c3\u00c2\ufffd]/.test(n) || !/^[A-Z]/.test(n))));
check("no internal name reaches the page", (text.match(/\bSky\b|COBIx/g) || []));

// 6. What stops the build: the row as read passes, and each of five changes to it is refused.
const planted = spawnSync("python3", ["-c", `
import copy, glob, json, sys
sys.path.insert(0, "kb")
import _build_review_matches as B
docs = [json.load(open(p, encoding="utf-8")) for p in sorted(glob.glob("kb/reference/review_matches/*.json"))]
doc = next(d for d in docs if d.get("courses"))
row = next(r for c in doc["courses"] for r in c["rows"] if 0 < r["score"] < 100)
said, reads = [s[0] for s in doc["skills"]], B.Reads(B.ROOT)
def stops(change):
    r = copy.deepcopy(row)
    change(r)
    try:
        B.check_row(r, said, "planted", reads)
    except B.Stop:
        return 1
    return 0
print(stops(lambda r: None), stops(lambda r: r["asked_by"][0].update(says=r["asked_by"][0]["says"] + " quickly")), stops(lambda r: r.update(says="Weld well.")),
      stops(lambda r: r["skills"].append("Works hard")), stops(lambda r: r.update(why="")), stops(lambda r: r.update(skills=[])))
`], { encoding: "utf8" });
check("a wrong word, a made-up skill, a bare low score and an unearned score each stop the build", planted.stdout.trim() !== "0 1 1 1 1 1" && (planted.stdout + planted.stderr).slice(-300));

// Every night: a course's title, units and member colleges follow the common courses, and the list follows the adoption page.
const night = fs.readFileSync("scripts/daily_build.sh", "utf8"), job = fs.readFileSync(".github/workflows/daily-dashboard.yml", "utf8");
const list = night.indexOf("python3 kb/_build_adopt_page.py"), ours = night.indexOf("python3 kb/_build_review_matches.py");
check("the nightly run rebuilds it after the adoption page's list", !(list > 0 && ours > list));
check("a failed rebuild warns and keeps yesterday's file",
  !/python3 kb\/_build_review_matches\.py \|\| \{ git checkout -- library\/adopt\/review_matches\.json [^\n]*::warning title=/.test(night));
check("the nightly run commits it", !/^ *git add library\/adopt\/review_matches\.json 2>\/dev\/null \|\| true$/m.test(job));

let bad = 0;
results.forEach(([n, ok]) => { console.log((ok ? "PASS " : "FAIL ") + n); if (!ok) bad++; });
console.log((results.length - bad) + "/" + results.length + " checks passed");
process.exit(bad ? 1 : 0);
