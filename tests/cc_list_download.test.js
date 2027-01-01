/* Every list of College Collections downloads as a spreadsheet: the rows as they are filtered and sorted, in the columns on show.

   Sam, 2026-12-26 (relayed): of the old Exhibits list, the download stays. It stands on every list, so the old list can go.

   The failures this guards: a file of the whole list while a filter is on; a file of the rows drawn so far; a column that is hidden on the page
   and in the file, or the other way round; a title a spreadsheet would run as a formula; a comma or a quote that splits a cell; accents that break.

   node tests/cc_list_download.test.js */
"use strict";
const path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(why) + "]")); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : ""), wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 9000); while (!fn() && Date.now() < end) await wait(40); return !!fn(); }
/* the file as rows of cells, read the way a spreadsheet reads it */
function cells(text) {
  const out = [[""]]; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], r = out[out.length - 1];
    if (q) { if (c === '"' && text[i + 1] === '"') { r[r.length - 1] += '"'; i++; } else if (c === '"') q = false; else r[r.length - 1] += c; }
    else if (c === '"') q = true;
    else if (c === ",") r.push("");
    else if (c === "\r" && text[i + 1] === "\n") { out.push([""]); i++; }
    else r[r.length - 1] += c;
  }
  return out.filter((r) => r.length > 1 || r[0]);
}

(async function () {
  const P = M.page(ROOT, "all"), w = P.w, d = w.document, $ = (q) => d.querySelector(q), $$ = (q) => Array.from(d.querySelectorAll(q));
  const files = [], links = [], BOM = /^\ufeff/;
  w.Blob = function (parts, o) { this.text = parts.join(""); this.type = o && o.type; };
  w.URL.createObjectURL = (b) => { files.push(b); return "blob:x" + files.length; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () { links.push([this.getAttribute("download"), this.getAttribute("href")]); };
  const rows = () => $$("#commons-root .ccol-table tbody tr").filter((r) => r.querySelector(".ccol-item-btn"));
  const go = async (hash) => { M.go(P, hash); await M.settle(250); await until(() => rows().length > 0); await M.settle(120); };
  const told = () => Number((/of ([\d,]+) loaded/.exec(txt($("#commons-root .ccol-note"))) || [])[1].replace(/,/g, ""));
  const last = () => files[files.length - 1].text, get = () => { $("#ccol-download").click(); return cells(last().replace(BOM, "")); };
  const heads = () => $$("#commons-root .ccol-table thead th").map((h) => txt(h));

  await go("#commons/lists/exhibits/path/ic");
  const all = told(), F = get();
  check("(1) ⭐ the word says how many rows the file holds, and it holds every row of the filter, not only the ones drawn",
    txt($("#ccol-download")) === "Download CSV (" + all.toLocaleString("en-US") + ")" && F.length === all + 1 && all > rows().length, [txt($("#ccol-download")), F.length, all, rows().length]);
  check("(1) ⭐ its rows stand in the page's order, each with its title and its status",
    rows().slice(0, 20).every((r, i) => F[i + 1][0] === r.querySelector(".ccol-item-btn").textContent && F[0].indexOf("Status") > 0 && heads().indexOf("Status") > 0 && F[i + 1][F[0].indexOf("Status")] === txt(r.children[heads().indexOf("Status")])), [F[1], txt(rows()[0])]);
  check("(1) ⭐ every row has as many cells as the heads", F.every((r) => r.length === F[0].length), F.filter((r) => r.length !== F[0].length).slice(0, 2));
  check("(1) the chips under a title come along, and the heads are the page's own",
    F[1][1].indexOf("Industry cert") >= 0 && F[0][0] === "Item" && F[0].slice(2).join("|") === heads().slice(1).join("|"), [F[0], F[1], heads()]);
  check("(1) the file is named for its list and its day, and the page says it is done",
    /^college-collections-exhibits-\d{4}-\d\d-\d\d\.csv$/.test(links[0][0]) && txt($("#commons-root .ccol-note [role=status]")) === "Downloaded " + all.toLocaleString("en-US") + " rows.", [links[0], txt($("#commons-root .ccol-note"))]);
  check("(1) accents open as they are, and it is a CSV", BOM.test(files[0].text) && /^text\/csv/.test(files[0].type), files[0].type);

  /* (2) a hidden column stays out */
  $$("#commons-root .ccol-cols button").filter((b) => /^Hide Status/.test(txt(b)))[0].click();
  await M.settle(150);
  check("(2) ⭐ a column hidden on the page is not in the file", F[0].indexOf("Status") > 0 && get()[0].indexOf("Status") < 0, get()[0]);

  /* (3) another list, after a search */
  await go("#commons/lists/subjects");
  const find = $("#commons-root .ccol-find");
  find.value = "math";
  find.dispatchEvent(new w.Event("input", { bubbles: true }));
  await M.settle(200);
  const S = get();
  check("(3) ⭐ a search narrows the file on another list too", S.length - 1 === told() && S.length > 1 && S.length < 40 && S.slice(1).every((r) => /math/i.test(r.join(" "))), [S.length, told(), S[1]]);

  /* (4) text a spreadsheet would run stays text */
  const made = w.CPL_CANONICAL_LISTS.sheet("x", ["Item"], [["=1+1"], ['He said "go", then'], ["-5"], ["plain – é"]]), G = cells(last().replace(BOM, ""));
  check("(4) ⭐ a title that starts like a formula is marked as text, and commas and quotes stay in their cell",
    made === "Downloaded 4 rows." && G.map((r) => r[0]).join("~") === "Item~'=1+1~He said \"go\", then~'-5~plain – é", G);

  console.log(`\n${n - bad}/${n} checks passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL threw " + String((e && e.stack) || e).slice(0, 600)); process.exit(1); });
