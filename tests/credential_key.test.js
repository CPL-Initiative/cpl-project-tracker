// One key for a credential in the issuers' skills file (S881; COBIx's finding on #3358, 2026-12-31). Four readers looked it
// up by the lower-cased name alone, so 30 credentials whose name holds a comma, a slash or parentheses read as having no
// issuer-published skills, Certified Welder (CW) and the NCLEX-RN among them.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, ".."), K = require("../credential_key.js");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8"), J = (p) => JSON.parse(read(p));
const results = [], check = (n, ok, d) => results.push([n, !!ok, d || ""]);

const rows = J("kb/it_ai_credential_catalog.json").credentials, panel = J("library/adopt/credential_skills.json").skills;
const pairs = rows.map((r) => [r.issuer, r.name]).concat([["Caf\u00e9 \u00a9 & Co.", "C++ / C# (Level 1\u00ae)"], [null, undefined], ["", "  A\u2122  "]]);
const py = JSON.parse(execFileSync("python3", ["-c", "import json,sys\nsys.path.insert(0,'kb')\nfrom credential_key import credential_key as k\n"
  + "print(json.dumps([k(*p) for p in json.load(sys.stdin)]))"], { cwd: ROOT, input: JSON.stringify(pairs), maxBuffer: 1 << 28 }).toString());
const off = pairs.filter((p, i) => K.key(p[0], p[1]) !== py[i]);
check("the pages' key and the builders' key are one, on every name in the catalog", py.length === pairs.length && !off.length, JSON.stringify(off.slice(0, 3)));
check("\u2b50 no two credentials of the catalog share a key", new Set(rows.map((r) => K.key(r.issuer, r.name))).size === rows.length);
check("every key of the skills file is one this function gives", Object.keys(panel).every((k) => { const at = k.indexOf("|"); return K.key(k.slice(0, at), k.slice(at + 1)) === k; }));
const welder = panel[K.key("American Welding Society", "Certified Welder (CW)")];
check("\u2b50 a name with parentheses finds its skills: Certified Welder (CW)", welder && welder.s && welder.s.length > 0);
/* A reader that builds a key of its own finds fewer. Every file that names the skills file is found here, so a new reader cannot be missed. */
const LOOKS_NOTHING_UP = { "credential_key.js": "the key itself", "kb/credential_key.py": "the key itself", "kb/_build_deck_numbers.py": "counts the statements", "commons_front.js": "names its source behind a figure",
  "cpl_pathways_credential.js": "names the file in a comment; cpl_pathways.js looks it up", "library/adopt/evidence.js": "matches by name, with the spaces left out, which is wider than a key" };
const here = (dir, ext) => fs.readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => (dir === "." ? "" : dir + "/") + f);
const readers = [...here(".", ".js"), ...here("kb", ".py"), ...here("scripts", ".js"), ...here("scripts", ".py"), ...here("library/adopt", ".js")]
  .filter((f) => /(^|[^_])credential_skills\.json/.test(read(f)) && !LOOKS_NOTHING_UP[f]);
check("the files that look a credential's skills up are found", readers.length >= 7, readers.join(" "));
readers.forEach((f) => check(f + " asks the one function", /credential_?[kK]ey\(|CPL_CREDENTIAL_KEY|\bK\.key\(/.test(read(f))));
check("both pages load the key before the script that asks for it", /credential_key\.js"[\s\S]*src="\.\/adopt\.js"/.test(read("library/adopt/index.html"))
  && /need\("credential_key\.js"[\s\S]{0,120}need\("commons_canonical_lists\.js"/.test(read("commons.js")));

const failed = results.filter((r) => !r[1]);
results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] ? "" : "  [" + r[2] + "]")));
console.log((results.length - failed.length) + "/" + results.length + " checks passed");
process.exit(failed.length ? 1 : 0);
