// A credential the catalog spells another way, or under another issuer, finds the skills on file for it (S881).
//
// Ten credentials had their issuer's skills on file and their pages showed none: the EMT exam's sat under an adult school,
// Network+ has a training agency as its issuer, and Microsoft's Excel Expert exam has two names. Each has a row in
// kb/reference/credential_skills_aliases.json: the catalog's own issuer and name, the entry that holds the skills, who gave
// it and when. kb/_build_credential_skills_panel.py, and no other script, joins them into the file every page reads.
//
// Guards, each a way a credential goes quiet, or says too much, without an error:
//   - an alias whose credential still finds no skills, or that the catalog no longer lists under that issuer and name;
//   - an alias that joins nothing: the entry it names is gone, or its credential has skills of its own now, which win;
//   - an alias that reaches past its own credential: to one near in name, to the Skills list, which names the credential of
//     each line, or to a card that finds its skills by its name alone (CPL Pathways and the evidence page).
// The catalog and the cards are main's nightly builds: a name that moves there fails the live data checks, never a pull
// request, whose run reads them as of the last good day (scripts/pin_status_data.sh).
// Run from repo root: node tests/credential_skills_aliases.test.js
const fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, ".."), K = require("../credential_key.js");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8"), J = (p) => JSON.parse(read(p));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const results = [], check = (n, ok, d) => results.push([n, !!ok, d || ""]);

const rows = J("kb/reference/credential_skills_aliases.json").aliases, panel = J("library/adopt/credential_skills.json").skills;
const key = (r) => K.key(r.issuer, r.name), named = (l) => l.map((r) => r.name + " (" + r.issuer + ")").join("; ");
const python = (code, ...args) => execFileSync("python3", ["-c", "import json, sys\nsys.path.insert(0, 'kb')\nimport _build_credential_skills_panel as B\n" + code, ...args],
  { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: "pipe" });

/* ── The aliases on file ── */
const FIELDS = ["issuer", "name", "skills_under", "given_by", "given_on", "why"];
let bad = rows.filter((r) => !same(Object.keys(r), FIELDS) || FIELDS.some((f) => !String(r[f]).trim()) || !/^20\d\d-[01]\d-[0-3]\d$/.test(r.given_on));
check("each alias names its credential by issuer and name, never by an id, and says who gave it, when and why", rows.length > 0 && !bad.length, named(bad));
const catalog = new Set(J("kb/it_ai_credential_catalog.json").credentials.map(key));
bad = rows.filter((r) => !catalog.has(key(r)));
check("⭐ the catalog lists each one under that issuer and name", !bad.length, named(bad));
const idle = JSON.parse(python("print(json.dumps(B.build()[1]))"));
check("⭐ each alias joins: the entry it names is on file, and its credential has no skills of its own", !idle.length, idle.join("; "));
bad = rows.filter((r) => { const e = panel[key(r)]; return !(e && e.s && e.s.length && same(e, panel[r.skills_under])); });
check("⭐ each one finds its skills by the key every page asks for, and they are the ones its alias names", !bad.length, named(bad));

/* ── No farther than its own credential ── */
const NEAR = [["National Registry of Emergency Medical Technicians", "Advanced Emergency Medical Technician"], ["Microsoft", "Microsoft Office Specialist: Excel Expert, Office 2016"],
  ["National Institute for Automotive Service Excellence", "School Bus Certification - S5 Suspension and Steering"]].map((x) => ({ issuer: x[0], name: x[1] }));
bad = NEAR.filter((r) => panel[key(r)] && rows.some((a) => same(panel[key(r)], panel[a.skills_under])));
check("⭐ a credential near in name takes none of it: another level, another year, another test", !bad.length, named(bad));
const copies = new Set(rows.filter((r) => same(panel[key(r)], panel[r.skills_under])).map(key)), all = Object.keys(panel), own = all.filter((k) => !copies.has(k)), first = {};
all.forEach((k) => (panel[k].s || []).forEach((l) => { first[l[0]] = first[l[0]] || k; }));
bad = Object.keys(first).filter((line) => copies.has(first[line]));
check("the Skills list names the credential a line was collected for, never an alias's", !bad.length, bad.slice(0, 3).join("; "));
const D = J("library/adopt/adopt_data.json"), under = (c, keys) => keys.filter((k) => k.endsWith("|" + K.fold(c.t))).length;
bad = D.credentials.concat(D.review).filter((c) => !panel[K.key(c.i, c.t)] && under(c, own) === 1 && under(c, all) > 1);
check("no card that finds its skills by its name alone loses them to an alias", !bad.length, bad.map((c) => c.t).join("; "));
const py = ["kb", "scripts"].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".py")).map((f) => d + "/" + f));
const readers = py.filter((f) => /\bskill_aliases\(|credential_skills_aliases/.test(read(f)));
check("one script joins the aliases, the skills file's builder", same(readers, ["kb/_build_credential_skills_panel.py", "kb/credential_key.py"]), readers.join(" "));

/* ── Made-up files: the join, and each alarm ── */
function build(skills, aliases) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "skill-aliases-")), dir = path.join(root, "kb", "reference");
  fs.mkdirSync(dir, { recursive: true });
  [["base", { source_built: "2026-12-15", skills }], ["aliases", { aliases }]].forEach((f) => fs.writeFileSync(path.join(dir, "credential_skills_" + f[0] + ".json"), JSON.stringify(f[1])));
  fs.writeFileSync(path.join(dir, "credential_issuers.json"), "{}");
  try { const got = JSON.parse(python("print(json.dumps(B.build(sys.argv[1])))", root)); return { skills: got[0].skills, idle: got[1] }; }
  catch (e) { return { stopped: String(e.stderr).trim().split("\n").pop() }; }
  finally { fs.rmSync(root, { recursive: true, force: true }); }
}
const EXAM = { t: "A", k: "exam areas", s: [["Weld a joint", "statement", ""]], u: "https://board.example/a", v: "all" }, OWN = { t: "B", s: [["Read a drawing", "domain", "40%"]] };
const LINK = { t: "C", f: ["A competency model", "https://model.example", "keyword"] };
const alias = (issuer, name, skills_under) => ({ issuer, name, skills_under: skills_under || "weld board|exam a" });
let b = build({ "weld board|exam a": EXAM, "zone school|exam z": OWN }, [alias("Agency, Inc.", "Exam A (2019)")]);
check("an alias gives its credential the entry it names, after every other, and leaves the rest as they were",
  same(b, { skills: { "weld board|exam a": EXAM, "zone school|exam z": OWN, "agency inc|exam a 2019": EXAM }, idle: [] }), JSON.stringify(b));
b = build({ "weld board|exam a": EXAM, "agency|exam a": LINK }, [alias("Agency", "Exam A")]);
check("a link to a framework gives way to the issuer's own words", same(b.skills["agency|exam a"], EXAM) && !b.idle.length, JSON.stringify(b));
b = build({ "weld board|exam a": EXAM, "agency|exam a": OWN }, [alias("Agency", "Exam A")]);
check("⭐ a credential's own skills win over its alias, and the build names it", same(b.skills["agency|exam a"], OWN) && b.idle.length === 1 && /^Exam A \(Agency\) has skills of its own/.test(b.idle[0]), JSON.stringify(b));
b = build({ "weld board|exam b": EXAM, "weld board|exam c": LINK }, [alias("Agency", "Exam A"), alias("Agency", "Exam C", "weld board|exam c"), alias("Agency", "Exam B", "weld board|exam b"), alias("Agency", "Exam D", "agency|exam b")]);
check("⭐ an alias whose entry is gone, holds a link alone, or is another alias joins nothing, and the build names it",
  same(Object.keys(b.skills), ["weld board|exam b", "weld board|exam c", "agency|exam b"]) && same(b.idle.map((x) => x.split(" finds none: ")[0]), ["Exam A (Agency)", "Exam C (Agency)", "Exam D (Agency)"]), JSON.stringify(b));
b = build({ "weld board|exam a": EXAM }, [alias("Agency", "Exam A"), alias("AGENCY", "Exam: A")]);
check("two aliases for one credential stop the build, which names it", /^two aliases for one credential .*Exam: A \(AGENCY\)$/.test(b.stopped), JSON.stringify(b));

const failed = results.filter((r) => !r[1]);
results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] ? "" : "  [" + r[2] + "]")));
console.log((results.length - failed.length) + "/" + results.length + " checks passed");
process.exit(failed.length ? 1 : 0);
