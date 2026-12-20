// AI Assist step 1 grouping (commons_assist.js; Commons views retirement plan, P0.4). Guards:
//   (1) the page folds and normalizes titles exactly as kb/_build_cr_reference.py does, on real CR text, from the
//       one table kb/title_abbreviations.json;
//   (2) a group needs Jaccard >= 0.6 AND the same-tab signal: Jaccard alone never groups, an empty signal never groups;
//   (3) seed-centered: an item like a member but not like the seed stays out, so a group cannot chain;
//   (4) curated or held items stay out; the seed is first at 100, then by score; at most 25;
//   (5) Copy prompt lists the whole group and ends with the LIGHTNING line;
//   (6) familyOf (the CR same-tab signal) matches the build's topic_families on real CR keys.
// Run from repo root: node tests/commons_assist.test.js
const fs = require("fs");
const { execFileSync } = require("child_process");
const A = require("../commons_assist.js");
const results = [];
function check(name, cond) { results.push([name, !!cond]); }

A.setFolds(JSON.parse(fs.readFileSync("kb/title_abbreviations.json", "utf8")));

// (1) parity with the build, on real text from the committed CR worklist plus the abbreviations' own cases
const raw = fs.readFileSync("kb/cr_reference_worklist.json", "utf8");
const sample = Array.from(new Set((raw.match(/"[^"\\]{4,120}"/g) || []).map(function (s) { return s.slice(1, -1); }))).slice(0, 3000)
  .concat(["Intro to Admin of Justice", "Adv Mgmt & Prin", "INTRO TO ADV (IA)", "advance  &  intro", "The Art of the Deal"]);
const py = "import sys, json, importlib.util\n" +
  "sp = importlib.util.spec_from_file_location('crr', 'kb/_build_cr_reference.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)\n" +
  "xs = json.load(sys.stdin)\n" +
  "print(json.dumps([[m.fold_abbrev(x), m.topic_key(x)] for x in xs]))\n";
const want = JSON.parse(execFileSync("python3", ["-c", py], { input: JSON.stringify(sample), maxBuffer: 64 << 20 }).toString());
const differ = sample.filter(function (s, i) { return A.fold(s) !== want[i][0] || A.norm(s) !== want[i][1]; });
check("(1) ⭐ fold and norm match kb/_build_cr_reference.py on " + sample.length + " real strings" +
  (differ.length ? " (first differing: " + JSON.stringify(differ[0]) + ")" : ""), sample.length > 100 && differ.length === 0);
check("(1) the abbreviations come from the shared table", A.norm("Intro to Admin & Mgmt") === "introduction administration management");

const T = function (x) { return x.title; }, S = function (x) { return x.sig; }, K = function (x) { return x.id; };
function it(id, title, sig, extra) { return Object.assign({ id: id, title: title, sig: sig }, extra || {}); }

// (2) Jaccard and the signal together
const seed = it("s", "Introduction to Administration of Justice", "ADJU");
const items = [seed,
  it("a", "Intro to Admin of Justice", "ADJU"),
  it("b", "Introduction to Administration of Justice", "POLS"),
  it("c", "Concepts of Criminal Law", "ADJU"),
  it("d", "Administration of Justice Introduction (AJ)", "ADJU")];
let g = A.group(seed, items, { title: T, signal: S, key: K });
const ids = g.map(function (m) { return m.item.id; });
check("(2) ⭐ an abbreviated twin with the same signal joins", ids.indexOf("a") > 0);
check("(2) ⭐ the same words under another signal stay out (never Jaccard alone)", ids.indexOf("b") < 0);
check("(2) unlike words under the same signal stay out", ids.indexOf("c") < 0);
check("(2) an empty signal never groups", A.group(it("e", "Welding I", ""), [it("f", "Welding I", "")], { title: T, signal: S, key: K }).length === 1);
check("(2) two-word titles that share one word stay apart (0.33 < 0.6)",
  A.group(it("w1", "Welding Safety", "WELD"), [it("w2", "Welding Metallurgy", "WELD")], { title: T, signal: S, key: K }).length === 1);

// (3) seed-centered, no chaining: m1 is like the seed, m2 is like m1 but not like the seed
const cs = it("cs", "first aid cpr", "HLTH");
const chain = [cs, it("m1", "first aid cpr aed", "HLTH"), it("m2", "cpr aed basic life support", "HLTH")];
g = A.group(cs, chain, { title: T, signal: S, key: K });
check("(3) ⭐ a group cannot chain past the seed", g.length === 2 && g[1].item.id === "m1");

// (4) eligibility, order, cap
const many = [it("seed", "Fire Technology Fundamentals", "FIRE")];
for (let i = 0; i < 40; i++) many.push(it("x" + i, "Fire Technology Fundamentals " + (i % 2 ? "I" : ""), "FIRE", { done: i === 3 }));
g = A.group(many[0], many, { title: T, signal: S, key: K, eligible: function (x) { return !x.done; } });
check("(4) the seed is first at 100", g[0].item.id === "seed" && g[0].score === 100);
check("(4) ⭐ a curated or held item stays out", g.every(function (m) { return m.item.id !== "x3"; }));
check("(4) at most 25, seed included", g.length === 25);
check("(4) sorted by score, highest first", g.slice(1).every(function (m, i, a) { return i === 0 || a[i - 1].score >= m.score; }));
check("(4) every score is 0-100", g.every(function (m) { return m.score >= 0 && m.score <= 100; }));

// (6) the topic family matches the build's topic_families on real CR keys (seed-centered, no chaining)
const pyFam = "import sys, json, importlib.util\n" +
  "sp = importlib.util.spec_from_file_location('crr', 'kb/_build_cr_reference.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)\n" +
  "xs = json.load(sys.stdin)\n" +
  "keys = sorted({m.topic_key(m.parse_rec(x)[3]) for x in xs} - {''})[:600]\n" +
  "fam = m.topic_families(keys)\n" +
  "print(json.dumps({'keys': keys, 'fam': {k: sorted(v) for k, v in fam.items()}}))\n";
const F = JSON.parse(execFileSync("python3", ["-c", pyFam], { input: JSON.stringify(sample), maxBuffer: 64 << 20 }).toString());
let famDiff = null;
F.keys.some(function (k) {
  const inFam = A.familyOf(k, F.keys);
  const js = F.keys.filter(function (o) { return o === k || inFam(o); }).sort();
  const py = F.fam[k];
  if (JSON.stringify(js) !== JSON.stringify(py)) { famDiff = { key: k, js: js.length, py: py.length }; return true; }
  return false;
});
check("(6) ⭐ familyOf matches topic_families on " + F.keys.length + " real CR keys" + (famDiff ? " (first differing: " + JSON.stringify(famDiff) + ")" : ""),
  F.keys.length > 100 && !famDiff);
check("(6) topic() reads the topic half as parse_rec does", A.topic("3.0 semester units in Welding") === "Welding" && A.topic("Basic Welding") === "Basic Welding");

// (5) the prompt
const p = A.prompt("Common CRs", A.group(seed, items, { title: T, signal: S, key: K }), { title: T, signalLabel: "the same topic family" });
check("(5) ⭐ Copy prompt lists every member and ends with the LIGHTNING line",
  /Intro to Admin of Justice/.test(p) && /the item you started from/.test(p) && p.trim().endsWith(A.LIGHTNING));

const failed = results.filter(function (r) { return !r[1]; });
results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0]); });
console.log(failed.length ? failed.length + " failed" : "all passed (" + results.length + ")");
process.exit(failed.length ? 1 : 0);
