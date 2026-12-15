// The Library's Made for list offers Student/Community (Sam, S789, 2026-12-10: "on the library revise, can you add an
// audience choice 'Student/Community'"). Guards that the tab, the public page, the schema file and the migration agree
// on one value, `community`, so the picker never offers a value the database refuses (cpl_library_for_ck).
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
let pass = 0, total = 0;
function check(name, cond, why) {
  total++; if (cond) { pass++; console.log("ok   " + name); } else console.log("FAIL " + name + (why ? "  [" + why + "]" : ""));
}
function lists(src) {
  const obj = (n) => { const m = new RegExp("var " + n + " = (\\{[^}]*\\});").exec(src); return m ? eval("(" + m[1] + ")") : null; };
  const order = /var FOR_ORDER = (\[[^\]]*\]);/.exec(src);
  return { kind: obj("FOR_KIND"), plural: obj("FOR_PLURAL"), order: order ? JSON.parse(order[1]) : null };
}
function ckValues(sql) {
  const m = /for_kind in \(([^)]*)\)/.exec(sql);
  return m ? m[1].split(",").map((s) => s.trim().replace(/'/g, "")) : null;
}
const tab = lists(read("library.js")), pub = lists(read("library/public_library.js"));
for (const [name, l] of [["library.js", tab], ["library/public_library.js", pub]]) {
  check(name + " offers Student/Community as `community`", l.kind && l.kind.community === "Student/Community", JSON.stringify(l.kind));
  check(name + " names its group Students and community", l.plural && l.plural.community === "Students and community");
  check(name + " lists it before Other", l.order && l.order.indexOf("community") >= 0 && l.order.indexOf("community") === l.order.indexOf("other") - 1, JSON.stringify(l.order));
  check(name + " has a word and a plural for every value it lists", l.order && l.order.every((k) => l.kind[k] && l.plural[k]));
}
check("the tab and the public page list the same values", JSON.stringify(tab.order) === JSON.stringify(pub.order));
const fwd = read("kb/migrations/2026-12-10_s789_library_for_kind_community.sql");
// The newest Made for migration (S810 added All colleges) is the one the tab must agree with now.
const latest = read("kb/migrations/2026-12-15_s810_library_for_kind_colleges.sql");
const rb = read("kb/migrations/2026-12-10_s789_library_for_kind_community_rollback.sql");
const schema = read("kb/supabase_cpl_library.sql");
check("the newest migration allows exactly the values the tab lists", JSON.stringify(ckValues(latest)) === JSON.stringify(tab.order), JSON.stringify(ckValues(latest)));
check("the S789 migration added community to the values before it", (ckValues(fwd) || []).indexOf("community") >= 0);
check("kb/supabase_cpl_library.sql carries the same check", JSON.stringify(ckValues(schema)) === JSON.stringify(tab.order), JSON.stringify(ckValues(schema)));
check("the migration writes no rows (DDL only)", !/\b(insert|update|delete)\b/i.test(fwd.replace(/^--.*$/gm, "")));
check("the rollback refuses while a record is made for community", /for_kind = 'community'/.test(rb) && /raise exception/.test(rb)
  && JSON.stringify(ckValues(rb.split("end $$;")[1])) === JSON.stringify(ckValues(fwd).filter((k) => k !== "community")));
check("a community piece offers a hint, not an entity's name", /kind === "community" \? "Optional: a cohort, program or group"/.test(read("library.js")));
console.log(pass + "/" + total + " checks passed");
process.exit(pass === total ? 0 : 1);
