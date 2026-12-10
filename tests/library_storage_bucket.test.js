// The Library's files live in a private Supabase Storage bucket (Sam, 2026-12-10, S789: "sounds good and supabase is
// a good call!"; cpl_memory d-library-upload-only-supabase-storage-s789; the lane's upload-only build, step 1).
//
// Guards the failure modes of kb/migrations/2026-12-10_s791_library_storage_bucket.sql:
//   A. The bucket is made public, or loses its size cap or its type list.
//   B. A policy lets anyone delete a file (a new version is a new object; nobody deletes from the page).
//   C. A policy opens the bucket to anon or authenticated without the team phrase or reviewer gate, or reaches past
//      the cpl-library bucket.
//   D. The governance map lacks the bucket (Rule 10 a3), or the home value or the rollback drift.
// Each policy check also runs on a copy with one gate removed, which must read red.
//
// Run: node tests/library_storage_bucket.test.js
const fs = require("fs");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const MIG = "kb/migrations/2026-12-10_s791_library_storage_bucket.sql";
const RB = "kb/migrations/2026-12-10_s791_library_storage_bucket_rollback.sql";
const RAW = fs.readFileSync(MIG, "utf8");
const ROLLBACK = fs.readFileSync(RB, "utf8");

// SQL without its comments, as statements.
function code(sql) { return sql.replace(/--[^\n]*/g, "").replace(/\s+/g, " ").trim(); }
function statements(sql) { return code(sql).split(";").map(function (s) { return s.trim(); }).filter(Boolean); }

const GATE = "bucket_id = 'cpl-library' and (public.team_pass_ok() or public.is_allowed_reviewer())";

// The storage.objects policies a file creates: [{name, cmd, roles, stmt}].
function policies(sql) {
  return statements(sql).filter(function (s) { return /^create policy /i.test(s) && / on storage\.objects /i.test(s); })
    .map(function (s) {
      const m = /^create policy "([^"]+)" on storage\.objects (?:as \w+ )?for (\w+)(?: to ([\w, ]+?))? (?:using|with check) /i.exec(s);
      return { name: m && m[1], cmd: m && m[2].toLowerCase(), roles: m && m[3] ? m[3].split(",").map(function (r) { return r.trim(); }) : ["public"], stmt: s };
    });
}

// Every using and with check clause of a policy carries the bucket and the gate, and the policy names only anon and
// authenticated. Returns the reasons it does not.
function gateFaults(sql) {
  const out = [];
  policies(sql).forEach(function (p) {
    if (!p.name) { out.push("unreadable policy: " + p.stmt.slice(0, 80)); return; }
    const clauses = (p.stmt.match(/\b(using|with check) \(/gi) || []).length;
    const gated = p.stmt.split(GATE).length - 1;
    if (!clauses || gated !== clauses) out.push(p.name + ": " + gated + " gated of " + clauses + " clauses");
    if (p.roles.some(function (r) { return r !== "anon" && r !== "authenticated"; })) out.push(p.name + ": role " + p.roles.join(","));
  });
  return out;
}
function deleteFaults(sql) {
  return policies(sql).filter(function (p) { return p.cmd === "delete" || p.cmd === "all"; }).map(function (p) { return p.name; });
}

// ── A. The bucket ──
{
  const ins = statements(RAW).filter(function (s) { return /^insert into storage\.buckets /i.test(s); });
  check("A ⭐ one bucket row, cpl-library, inserted private", ins.length === 1 &&
    /values \('cpl-library', 'cpl-library', false, 52428800,/.test(ins[0]), ins[0]);
  check("A ⭐ a bucket already there is set private, never left public", ins.length === 1 &&
    /on conflict \(id\) do update set public = false, file_size_limit = 52428800,/.test(ins[0]) &&
    !/public = true|, true, 52428800/i.test(code(RAW)));
  check("A nothing else in the file makes a bucket public", !/update storage\.buckets/i.test(code(RAW)));
  const want = ["application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "image/png", "image/jpeg", "image/gif", "image/webp", "video/mp4"].sort().join("|");
  const lists = (ins[0] || "").match(/array\[[^\]]*\]/g) || [];
  check("A ⭐ the type list is PDF, docx, pptx, xlsx, four image types and MP4, the same on insert and on conflict",
    lists.length === 2 && lists.every(function (l) { return (l.match(/'[^']+'/g) || []).map(function (t) { return t.slice(1, -1); }).sort().join("|") === want; }),
    lists.join(" / "));
  check("A no SVG and no HTML (either can carry script)", !/image\/svg|text\/html/.test(code(RAW)));
  check("A the runner's header declares the one bucket row", /^-- declared-rows: storage\.buckets 1$/m.test(RAW));
}

// ── B. Nobody deletes ──
{
  check("B ⭐ no delete (or all) policy on storage.objects", deleteFaults(RAW).length === 0, deleteFaults(RAW).join(", "));
  check("B the file grants no delete on storage at all", !/grant [^;]*delete[^;]* on storage/i.test(code(RAW)));
  const mutated = RAW.replace('create policy "cpl library change" on storage.objects for update',
    'create policy "cpl library change" on storage.objects for delete');
  check("B the check reads red on a copy with a delete policy", deleteFaults(mutated).length === 1);
}

// ── C. The gate ──
{
  const ps = policies(RAW);
  check("C ⭐ three policies on the bucket: read, add, change", ps.length === 3 &&
    ps.map(function (p) { return p.cmd; }).sort().join(",") === "insert,select,update", ps.map(function (p) { return p.name + ":" + p.cmd; }).join(", "));
  check("C ⭐ every clause of every policy carries the bucket and the team phrase or reviewer gate; anon and authenticated only",
    gateFaults(RAW).length === 0, gateFaults(RAW).join("; "));
  check("C each policy is dropped before it is made (re-runnable)", ps.every(function (p) {
    return new RegExp('drop policy if exists "' + p.name + '" on storage\\.objects', "i").test(code(RAW)); }));
  // The mutations: one gate removed, the phrase or reviewer branch alone, another bucket, the public role.
  const noGate = RAW.replace("using (bucket_id = 'cpl-library' and (public.team_pass_ok() or public.is_allowed_reviewer()));",
    "using (bucket_id = 'cpl-library');");
  check("C ⭐ the check reads red on a copy with the read policy's gate removed", noGate !== RAW && gateFaults(noGate).length === 1, gateFaults(noGate).join("; "));
  const halfGate = RAW.replace("with check (bucket_id = 'cpl-library' and (public.team_pass_ok() or public.is_allowed_reviewer()));\ndrop policy if exists \"cpl library change\"",
    "with check (bucket_id = 'cpl-library' and true);\ndrop policy if exists \"cpl library change\"");
  check("C the check reads red on a copy whose add policy checks nothing", halfGate !== RAW && gateFaults(halfGate).length === 1);
  const otherBucket = RAW.replace(/for update\n  to anon, authenticated\n  using \(bucket_id = 'cpl-library'/, "for update\n  to anon, authenticated\n  using (bucket_id = 'commons-handover'");
  check("C the check reads red on a copy that reaches another bucket", otherBucket !== RAW && gateFaults(otherBucket).length === 1);
  const publicRole = RAW.replace("for select\n  to anon, authenticated", "for select\n  to public");
  check("C the check reads red on a copy granted to public", publicRole !== RAW && gateFaults(publicRole).length === 1);
  check("C the file touches no other bucket's policies", !/drop policy[^;]*"(?!cpl library )[^"]*" on storage\.objects/i.test(code(RAW)));
}

// ── D. Governance, the home value, the rollback ──
{
  const map = JSON.parse(fs.readFileSync("kb/governance_surface_map.json", "utf8"));
  const why = (map.dismissed || {})["bucket:cpl-library"] || (map.mapped || {})["bucket:cpl-library"];
  check("D ⭐ the governance map names the bucket, with its reason", typeof why === "string" && why.length > 200 &&
    /team_pass_ok\(\) or is_allowed_reviewer\(\)/.test(why) && /No policy deletes/.test(why), String(why).slice(0, 120));
  const home = "check (home in ('drive', 'public_repo', 'vault', 'web', 'library', 'not_filed'))";
  check("D ⭐ cpl_library.home takes `library`, in the migration and the schema of record",
    code(RAW).indexOf(home) >= 0 && code(fs.readFileSync("kb/supabase_cpl_library.sql", "utf8")).indexOf(home) >= 0);
  check("D the rollback drops the three policies and puts the home check back, refusing while a record is filed in the bucket",
    ["cpl library read", "cpl library add", "cpl library change"].every(function (n) { return ROLLBACK.indexOf('drop policy if exists "' + n + '" on storage.objects') >= 0; }) &&
    code(ROLLBACK).indexOf("check (home in ('drive', 'public_repo', 'vault', 'web', 'not_filed'))") >= 0 &&
    /if exists \(select 1 from public\.cpl_library where home = 'library'\) then raise exception/.test(code(ROLLBACK)));
  check("D the rollback keeps every file: no delete from storage", !/delete from storage\./i.test(code(ROLLBACK)));
  check("D the migration is not pointed at by .apply (the conductor decides when it applies)",
    fs.readFileSync("kb/migrations/.apply", "utf8").indexOf("s791_library_storage_bucket") < 0);
}

let failed = 0;
results.forEach(function (r) { if (!r[1]) failed++; console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n       " + r[2])); });
console.log("\nlibrary_storage_bucket.test.js: " + (results.length - failed) + "/" + results.length + " checks passed");
process.exit(failed ? 1 : 0);
