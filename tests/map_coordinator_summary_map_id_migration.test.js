// tests/map_coordinator_summary_map_id_migration.test.js
//
// map_coordinator_summary() GAINS MAP'S INSTITUTION ID AND LOSES NOTHING (Sam, 2026-12-16, S819: "match funding
// rows to MAP by MAP's institution id instead of by college name"). A return type cannot change in place, so the
// function is dropped and created again. What fails without this file:
//   M1  a column the page reads today is renamed, reordered or dropped.
//   M2  STABLE, SECURITY DEFINER or search_path is lost in the re-create.
//   M3  a grant is lost (the page calls it as anon) or PUBLIC is left holding EXECUTE.
//   M4  the drop and the create are not one transaction (a reader between them finds no function).
//   M5  it returns a name, an email or a person.
//   M6  the rollback is not the function as the last migration left it.
//   M7  the apply pointer names it before its grants are read live.
//
// Run from repo root: `npm test` (or `node tests/map_coordinator_summary_map_id_migration.test.js`).
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [];
const check = (n, c) => results.push([n, !!c]);

const MIG = read("kb/migrations/2026-12-16_s819_coordinator_summary_map_id.sql");
const BACK = read("kb/migrations/2026-12-16_s819_coordinator_summary_map_id_rollback.sql");
const RECEIPT = JSON.parse(read("kb/migrations/2026-12-16_s819_coordinator_summary_map_id_receipt.json"));
const PREV = read("kb/migrations/2026-11-25_nc_lead_from_contacts.sql");

const body = (sql) => /create function public\.map_coordinator_summary\(\)[\s\S]*?\$\$;/.exec(sql)[0];
const prevBody = /create or replace function public\.map_coordinator_summary\(\)[\s\S]*?\$\$;/.exec(PREV)[0];
const cols = (sql) => /returns table \(([\s\S]*?)\)\s*language/.exec(sql)[1].replace(/\s+/g, " ").trim();
const GRANTS = /revoke all on function public\.map_coordinator_summary\(\) from public;\s*grant execute on function public\.map_coordinator_summary\(\) to anon, authenticated, service_role;/;

check("M1: the eight columns stand, in order, and two are appended",
  cols(body(MIG)) === cols(prevBody) + ", map_college_id integer, entity_kind text");
check("M2: STABLE, SECURITY DEFINER and search_path public are kept, forward and back",
  [MIG, BACK].every((s) => /language sql stable security definer set search_path = public as \$\$/.test(body(s))));
check("M3: the grants are re-stated exactly as the last file to state them left them",
  [MIG, BACK, PREV].every((s) => GRANTS.test(s)));
check("M4: drop and create run in one transaction", [MIG, BACK].every((s) =>
  /\nbegin;\s*drop function if exists public\.map_coordinator_summary\(\);\s*create function/.test(s) && /\ncommit;\s*$/.test(s)));
const sel = /\$\$([\s\S]*?)\$\$/.exec(body(MIG))[1];
const top = sel.split(/\n\s*from public\.map_college_contacts c/)[0];
check("M5: it returns booleans, a time, an id and a kind, and no name, email or person",
  (top.match(/\bas (\w+)/g) || []).join(" ") ===
    "as has_coordinator as has_primary_contact as has_landing_page as last_synced as has_cpl_assistant as has_nc_cpl_lead as nc_lead_title_near as map_college_id as entity_kind" &&
  /^\s*select c\.college,/.test(top) && !/select[^;]*\b(c\.\w*email|c\.cpl_coordinator|c\.primary_contact|c\.nc_cpl_lead)\s*(,|as\b(?! has))/i.test(top.replace(/\([^()]*\)/g, "()")));
check("M5b: the eight existing expressions are the previous file's, character for character",
  sel.split("m.college_id as map_college_id")[0].replace(/,\s*$/, "").trim() ===
    /\$\$([\s\S]*?)\$\$/.exec(prevBody)[1].split(/\n\s*from public\.map_college_contacts c/)[0].trim());
check("M6: the rollback restores the function the previous file created, expression for expression",
  body(BACK).replace(/^create function/, "create or replace function") === prevBody);
check("M6b: the id comes from map_colleges, a canonical name before a variant, one row",
  /from public\.map_colleges mc/.test(sel) && /unnest\(mc\.variants\)/.test(sel) &&
  /order by \(lower\(trim\(mc\.college_name\)\) = lower\(trim\(c\.college\)\)\) desc, mc\.college_id\s+limit 1/.test(sel));
check("M7: the apply pointer does not name this file, and the receipt says what to read before it does",
  !/coordinator_summary_map_id/.test(read("kb/migrations/.apply")) && /^NOT APPLIED/.test(RECEIPT.apply.status) &&
  RECEIPT.after_selects.length >= 3 && /has_function_privilege/.test(RECEIPT.grants.live_check_before_apply) &&
  RECEIPT.writes_rows === 0);

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
