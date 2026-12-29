/* A combination a person saved, not yet joined by the build, waits under its own filter on the Exhibits list.

   Sam, 2026-12-26 (relayed): of the old Exhibits list, Combinations waiting stays, as a filter.

   The failures this guards: a saved combination nobody can find until the build has run; a title of a family (each ASE bundle stays its own
   title, Sam, 2026-11-11) that waits for a join that never comes; a rename taken for a combination; the filter standing at zero.

   node tests/cc_combinations_waiting.test.js */
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(why) + "]")); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : ""), wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 9000); while (!fn() && Date.now() < end) await wait(40); return !!fn(); }
const rel = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/exhibits_related.json"), "utf8")), plain = rel.titles.map((t) => t[0]).filter((t) => /^[A-Z][A-Za-z ]{14,}$/.test(t));
const [joined, other, renamed, alone, moved] = [plain[10], plain[20], plain[30], plain[40], plain[50]];
const family = Object.keys(rel.families || {})[0], member = Object.keys(((rel.families || {})[family] || {}).members || {}).filter((t) => rel.titles.some((x) => x[0] === t))[0];
const PRE = "_CREDENTIAL_REVIEW::", NAME = "unified_title_override", JOIN = "unified_title_merge_confirm";
const row = (title, field, value) => ({ course_id: PRE + title, field: field, value: value, reviewed_at: "2026-12-26T00:00:00Z", reviewer_label: "" });

/* the page, with these decisions saved; `fails` picks the reads that get no good answer */
async function list(saved, fails) {
  const P = M.page(ROOT, "all"), w = P.w, d = w.document, was = w.fetch;
  w.fetch = function (url, init) {
    if (!/\/rest\/v1\//.test(String(url))) return was.call(this, url, init);
    if (fails && fails(decodeURIComponent(String(url)))) return Promise.resolve({ ok: false, status: 500, headers: { get: () => null }, json: () => Promise.resolve({ message: "down" }), text: () => Promise.resolve("down") });
    const q = decodeURIComponent(String(url)), field = ((/field=in\.\(([^)]*)\)/.exec(q) || [])[1] || "").split(","), pre = (/course_id=like\.([^*]*)\*/.exec(q) || [])[1];
    const rows = /kb_curation/.test(q) && pre ? saved.filter((r) => field.indexOf(r.field) >= 0 && r.course_id.indexOf(pre) === 0) : [];
    return Promise.resolve({ ok: true, status: 200, headers: { get: (h) => (/content-range/i.test(h) ? "0-" + rows.length + "/" + rows.length : "application/json") }, json: () => Promise.resolve(rows), text: () => Promise.resolve(JSON.stringify(rows)) });
  };
  const $$ = (q) => Array.from(d.querySelectorAll(q)), rows = () => $$("#commons-root .ccol-table tbody tr").filter((r) => r.querySelector(".ccol-item-btn"));
  M.go(P, "#commons/lists/exhibits");
  await M.settle(300);
  await until(() => rows().length > 0);
  await M.settle(500);
  /* The filters stand in the menu named Show (Sam, 2026-12-29), so the word is looked for with that menu open. */
  const show = () => { const b = d.querySelector("#ccol-menu-0-b"); if (b && b.getAttribute("aria-expanded") !== "true") b.click(); return $$("#ccol-menu-0 label"); };
  return { d, rows, word: () => show().filter((l) => /^Combinations waiting/.test(txt(l)))[0], side: () => txt(d.querySelector("#commons-root .ccol-side")) };
}

(async function () {
  check("the file gives five plain titles and a family member to test with", !!(joined && other && renamed && alone && moved && family && member), [joined, other, renamed, alone, moved, family, member]);
  const L = await list([row(joined, NAME, other), row(joined, JOIN, other), row(renamed, NAME, "Another name"), row(alone, JOIN, other), row(moved, JOIN, other), row(moved, NAME, "Another name"), row(member, NAME, family), row(member, JOIN, family)]);
  await until(() => L.word(), 6000);
  check("(1) ⭐ one combination waits: a rename, a half-saved one, one renamed since and a family title do not count", !!L.word() && txt(L.word().querySelector(".ccol-menu-n")) === "1", txt(L.word()));
  if (L.word()) { L.word().querySelector("input").click(); await M.settle(250); }
  check("(1) ⭐ the filter shows that title alone", L.rows().map((r) => txt(r.querySelector(".ccol-item-btn"))).join("|") === joined, L.rows().slice(0, 3).map(txt));
  L.rows()[0].querySelector(".ccol-item-btn").click(); await M.settle(200);
  check("(1) ⭐ its details say what it joins and when it leaves", L.side().indexOf("Saved as one title with " + other + ". The nightly build joins them") >= 0, L.side().slice(0, 500));
  const none = await list([row(member, NAME, family), row(member, JOIN, family)]);
  check("(2) ⭐ with none waiting the word is not in the menu", !none.word(), txt(none.word()));

  /* COBIx, #5563: this read feeds one filter. That saving stays on without it is checked in canonical_lists_exhibits.test.js (5). */
  const lost = await list([row(joined, NAME, other), row(joined, JOIN, other)], (u) => u.indexOf("course_id=like." + PRE) >= 0);
  await M.settle(600);
  check("(3) a failed read of combinations leaves the list whole and only this filter out", lost.rows().length > 0 && !lost.word(), [lost.rows().length, txt(lost.word())]);

  console.log(`\n${n - bad}/${n} checks passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL threw " + String((e && e.stack) || e).slice(0, 600)); process.exit(1); });
