/* The 37 cards ruled on Disciplines to confirm, December 29, 2026: the ruling file, the SQL, its undo and its receipt
 * hold the same rows, and nothing in them can touch another row.
 * The failure this guards: a hand-made list of course numbers where one row is lost, doubled or put in another subject. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
let bad = 0;
const check = (name, ok, extra) => { console.log((ok ? "ok    " : "FAIL  ") + name + (ok ? "" : "  -- " + JSON.stringify(extra))); if (!ok) bad++; };

const NAME = "kb/migrations/2026-12-29_s880_disciplines_to_confirm";
const FIELD = { single: "discipline", bulk: "discipline_bulk_confirm" };
const ruled = rd("kb/reference/disciplines_to_confirm_rulings_2026-12-29.csv").trim().split("\n").slice(1)
  .map((l) => { const c = l.split(","); return { id: c[0], batch: c[1], kind: c[2], subject: c.slice(3).join(",").replace(/^"|"$/g, "") }; });
const sql = rd(NAME + ".sql"), undo = rd(NAME + "_rollback.sql"), rec = JSON.parse(rd(NAME + "_receipt.json"));
const rows = (sql.match(/^ {2}\('.*'\)(?=,?$)/gm) || []);
const made = rows.map((r) => { const m = r.match(/^ {2}\('([^']+)', '([^']+)', '((?:[^']|'')+)', '([^']+)'\)$/); return { id: m[1], field: m[2], subject: m[3].replace(/''/g, "'"), by: m[4] }; });

const key = (id, f, s) => id + "|" + f + "|" + s;
const want = ruled.map((r) => key(r.id, FIELD[r.kind], r.subject)).sort(), got = made.map((r) => key(r.id, r.field, r.subject)).sort();
check("37 cards ruled, each once, 21 and 16 by batch", ruled.length === 37 && new Set(ruled.map((r) => r.id)).size === 37
  && ruled.filter((r) => r.batch === "1").length === 21 && ruled.filter((r) => r.batch === "2").length === 16, ruled.length);
check("the SQL writes those rows and no other", JSON.stringify(want) === JSON.stringify(got), { want: want.length, got: got.length });
check("two cards move, and WELD M1137 stays in Welding", JSON.stringify(ruled.filter((r) => r.kind === "single").map((r) => r.id + " " + r.subject).sort())
  === JSON.stringify(["ENVR M1027 Ecology", "KINE M1864 Sociology"]) && ruled.some((r) => r.id === "WELD M1137" && r.kind === "bulk" && r.subject === "Welding"));
const mq = rd("kb/reference/mq_disciplines.json");
check("every subject is a discipline of the handbook, letter for letter", ruled.every((r) => mq.includes('"' + r.subject + '"')), ruled.filter((r) => !mq.includes('"' + r.subject + '"')));
check("one insert, on conflict do nothing, one cohort, the exact count declared", (sql.match(/\binsert into\b/g) || []).length === 1
  && /\non conflict do nothing;\n$/.test(sql) && !/\b(update|delete|truncate|drop)\b(?! (?:from a fresh|nothing))/i.test(sql.replace(/^--.*$/gm, ""))
  && made.every((r) => r.by === "cc-subjects-s880c@bot") && /^-- declared-rows: public\.kb_curation 37\n/.test(sql));
check("the undo takes out this cohort alone", (undo.match(/\bdelete from\b/g) || []).length === 1
  && /where reviewer_email = 'cc-subjects-s880c@bot' and field in \('discipline', 'discipline_bulk_confirm'\);\n$/.test(undo));
const md5 = crypto.createHash("md5").update(rows.join("\n")).digest("hex");
check("the receipt counts and fingerprints the rows", rec.rows.discipline === 2 && rec.rows.discipline_bulk_confirm === 35 && rec.rows_md5 === md5 && sql.includes(md5), { md5, rec: rec.rows_md5 });
console.log(bad ? bad + " failed" : "all passed"); process.exit(bad ? 1 : 0);
