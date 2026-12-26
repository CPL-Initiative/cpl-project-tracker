/* Titles and labels on College Collections name the thing itself.

   Sam, 2026-12-26: "use more direct and descriptive style ... I don't like to start statements with How, what, where..."

   The failures this guards: a label that opens on a question word comes back in a script the Commons loads; and a label that was made
   shorter now repeats one its table or its details panel already had (Status twice, Owner twice).

   node tests/cc_direct_headings.test.js */
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(why) + "]")); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : ""), wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 8000); while (!fn() && Date.now() < end) await wait(40); return !!fn(); }
const OPENS = "(?:How|What|Where|When|Why|Who|Which) ", LABEL = new RegExp("[\"'][^\"'A-Za-z]{0,3}" + OPENS + "[a-zA-Z' (]{2,48}[\"':?)]", "g");
/* One line stays: the prompt a person copies for a bot says how its job was counted. It is no heading on a page. */
/* Programs and the four outcome lists read the live database, which a test never does. */
const LIVE = 5;
const KEPT = { "commons_front.js": ['"How it was counted:'] };

(async function () {
  const files = fs.readdirSync(ROOT).filter((f) => /^commons.*\.js$/.test(f) && !/^commons_data\.js$/.test(f)), found = [];
  files.forEach((f) => (fs.readFileSync(path.join(ROOT, f), "utf8").match(LABEL) || []).forEach((m) => { if ((KEPT[f] || []).indexOf(m) < 0) found.push(f + " " + m); }));
  check("(1) ⭐ no label in a script the Commons loads opens on a question word (" + files.length + " scripts read)", files.length > 20 && !found.length, found.slice(0, 6));
  check("(2) the reader can find one: the kept line is still there", LABEL.test('["Where it stands", x]') && /"How it was counted:/.test(fs.readFileSync(path.join(ROOT, "commons_front.js"), "utf8")));

  const P = M.page(ROOT, "all"), d = P.w.document; M.go(P, "#commons/lists/subjects"); const twice = [], asks = [], seen = [];
  await until(() => d.querySelector(".ccol-lc")); const lists = [...d.querySelectorAll(".ccol-lc")].map((c) => c.getAttribute("data-list"));
  for (const tab of lists) {
    M.go(P, "#commons/lists/" + tab);
    if (!(await until(() => d.querySelector(".ccol-table tbody tr .ccol-item-btn") && P.w.location.hash.indexOf("lists/" + tab) > 0, 5000))) continue;
    d.querySelector(".ccol-table tbody tr .ccol-item-btn").click(); await until(() => d.querySelector(".ccol-side .ccol-dt"), 1500);
    const heads = [...d.querySelectorAll(".ccol-table thead th")].map(txt).filter(Boolean), side = [...d.querySelectorAll(".ccol-side .ccol-dt")].map(txt).filter(Boolean);
    seen.push(tab + ":" + heads.length + "/" + side.length);
    [["table", heads], ["details", side]].forEach(([where, L]) => { L.filter((x, i) => L.indexOf(x) !== i).forEach((x) => twice.push(tab + " " + where + ": " + x)); L.filter((x) => new RegExp("^" + OPENS).test(x)).forEach((x) => asks.push(tab + " " + where + ": " + x)); });
  }
  check("(3) ⭐ the lists were drawn and read, tables and details panels", lists.length > 9 && seen.length >= lists.length - LIVE && seen.filter((s) => !/\/0$/.test(s)).length >= seen.length - 2, [lists, seen]);
  check("(4) ⭐ no drawn heading or label opens on a question word", !asks.length, asks.slice(0, 6));
  check("(5) ⭐ and none stands twice in one table or one details panel", !twice.length, twice.slice(0, 6));
  console.log((n - bad) + "/" + n + " checks passed"); process.exit(bad ? 1 : 0);
})();
