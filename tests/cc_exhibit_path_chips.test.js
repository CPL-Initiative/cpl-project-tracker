/* The CPL type of every exhibit title, as quiet chips on its row, each opening its own filter.

   Sam, 2026-12-26, passing on COBIx's spec: one chip for each path a title carries, the most used first, none for a title with no path; a chip
   opens that filter; the details header shows the same chips with their counts, in place of the line "MAP exhibits, by path".

   The failures this guards: a title that hides one of its ways to credit; an empty chip; a chip that chooses the row instead of opening its
   filter; an address that lands on the whole list; a count somebody typed. Every expected figure is counted here from the same file.

   node tests/cc_exhibit_path_chips.test.js */
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(why) + "]")); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : ""), num = (t) => Number(String(t).replace(/,/g, ""));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 8000); while (!fn() && Date.now() < end) await wait(40); return !!fn(); }
const WORDS = { ic: "Industry cert", cx: "Credit by exam", pr: "Portfolio", sa: "Exam score", other: "Other path" };
const file = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/exhibits_related.json"), "utf8"));
const TITLES = file.titles.map((t) => ({ title: t[0], paths: (t[6] || []).filter((p) => p[1] > 0).sort((a, b) => b[1] - a[1]) }));

(async function () {
  const P = M.page(ROOT, "all"), w = P.w, d = w.document, $ = (q) => d.querySelector(q), $$ = (q) => Array.from(d.querySelectorAll(q));
  const rows = () => $$("#commons-root .ccol-table tbody tr").filter((r) => r.querySelector(".ccol-item-btn"));
  const chips = (e) => Array.from(e.querySelectorAll(".ccol-chip")), types = () => {
    /* The types stand in the menu named CPL type (Sam, 2026-12-29): a tick box for each, with its count. */
    const b = $("#ccol-menu-1-b");
    if (b && b.getAttribute("aria-expanded") !== "true") b.click();
    return $$("#ccol-menu-1 label").map((l) => ({ on: l.querySelector("input").checked, says: txt(l.querySelector("span")) + " (" + txt(l.querySelector(".ccol-menu-n")) + ")" }));
  }, pressed = () => types().filter((t) => t.on).map((t) => t.says).join(" | ");
  const go = async (hash) => { M.go(P, hash); await M.settle(250); await until(() => rows().length > 0, 9000); await M.settle(120); };

  /* (1) The address of a filter lands on it, and its count is the file's own. */
  await go("#commons/lists/exhibits/path/ic");
  const bar = types().map((t) => t.says);
  check("(1) ⭐ #commons/lists/exhibits/path/ic lands on the Exhibits list at that filter", /^Industry cert \([\d,]+\)$/.test(pressed()), pressed());
  check("(1) ⭐ every row it shows carries that chip", rows().length > 0 && rows().every((r) => chips(r).some((c) => txt(c) === WORDS.ic)), rows().filter((r) => !chips(r).some((c) => txt(c) === WORDS.ic)).map(txt).slice(0, 2));
  check("(1) the five types stand together, each with its count", bar.length === Object.keys(WORDS).filter((c) => TITLES.some((t) => t.paths.some((p) => p[0] === c))).length && bar.every((b) => /^(Industry cert|Credit by exam|Portfolio|Exam score|Other path) \([\d,]+\)$/.test(b)), bar);
  const told = Object.fromEntries(bar.map((b) => [b.replace(/ \([\d,]+\)$/, ""), num(/\(([\d,]+)\)/.exec(b)[1])]));
  const inFile = (c) => TITLES.filter((t) => t.paths.some((p) => p[0] === c && p[1] > 0)).length;
  check("(1) ⭐ each count is the file's own number of titles: one waiting for a rename has two rows and counts once", Object.keys(WORDS).every((c) => !inFile(c) || told[WORDS[c]] === inFile(c)), [told, Object.keys(WORDS).map((c) => [c, inFile(c)])]);

  /* (2) A chip for each path, the most used first; none for a title with none. */
  const row = async (title) => { await go("#commons/lists/exhibits/" + encodeURIComponent(title)); return rows().filter((r) => txt(r.querySelector(".ccol-item-btn")) === title)[0]; };
  const plain = (t) => /^[A-Za-z0-9 ]+$/.test(t.title) && t.title.length > 12;
  let two = null, none = null, r2 = null, r0 = null;
  for (const t of TITLES.filter((x) => plain(x) && x.paths.length === 2 && x.paths[0][1] > x.paths[1][1]).slice(0, 6)) { r2 = await row(t.title); if (r2) { two = t; break; } }
  check("(2) ⭐ a title with two paths shows two chips, the most used first", !!two && chips(r2).map(txt).join("|") === two.paths.map((p) => WORDS[p[0]] || p[0]).join("|"), [two, r2 && chips(r2).map(txt)]);
  const c0 = r2 && chips(r2)[0], code = two && two.paths[0][0];
  check("(2) ⭐ a chip's name says it is a filter and how many titles it holds", !!c0 && c0.getAttribute("aria-label") === "Filter: " + WORDS[code] + ", " + Number(told[WORDS[code]]).toLocaleString("en-US") + " titles", c0 && c0.getAttribute("aria-label"));
  check("(2) the chip stands after the title, inside the same cell, and is a link", !!c0 && c0.tagName === "A" && c0.closest("td") === r2.querySelector(".ccol-item-btn").closest("td") && !!(r2.querySelector(".ccol-item-btn").compareDocumentPosition(c0) & 4));

  /* (3) A press on a chip opens its filter; the row under it is not chosen. The details header shows the same chips with counts. */
  const before = txt($("#commons-root .ccol-side-h"));
  c0.click(); await until(() => w.location.hash === "#commons/lists/exhibits/path/" + code, 3000); await M.settle(250); await until(() => rows().length > 1, 6000);
  check("(3) ⭐ a press opens that filter", w.location.hash === "#commons/lists/exhibits/path/" + code && pressed().indexOf(WORDS[code] + " (") === 0, [w.location.hash, pressed()]);
  /* The row listens for a press too, so the chip keeps its own: it never reaches the row or the page around it. */
  r2 = await row(two.title); let reached = 0; const heard = () => { reached++; }; r2.addEventListener("click", heard);
  const press = new w.MouseEvent("click", { bubbles: true, cancelable: true }); press.preventDefault(); chips(r2)[0].dispatchEvent(press); r2.removeEventListener("click", heard);
  check("(3) ⭐ a press on a chip never reaches the row under it", reached === 0, reached);
  r2 = await row(two.title); r2.querySelector(".ccol-item-btn").click(); await M.settle(150);
  const head = $("#commons-root .ccol-side-chips");
  check("(3) ⭐ the details header carries the same chips, each with this title's own count", !!head && chips(head).map(txt).join("|") === two.paths.map((p) => (WORDS[p[0]] || p[0]) + " " + Number(p[1]).toLocaleString("en-US")).join("|"), [head && chips(head).map(txt), before]);
  check("(3) the plain line they replace is gone", !/MAP exhibits, by path/.test(txt($("#commons-root"))));
  for (const t of TITLES.filter((x) => plain(x) && !x.paths.length).slice(0, 8)) { r0 = await row(t.title); if (r0) { none = t; break; } }
  check("(3) ⭐ a title with no path shows no chip, on its row or in its details", !!none && !chips(r0).length && (r0.querySelector(".ccol-item-btn").click(), await M.settle(150), !$("#commons-root .ccol-side-chips")), none);

  /* (4) Quiet by design: the design system's own tokens, no color for a type, a ring for the keyboard. */
  const css = $$("style").map((x) => x.textContent).join("\n"), rule = (/\.ccol-chip\{([^}]*)\}/.exec(css) || [])[1] || "",
    edge = (/\.ccol-chip::after\{([^}]*)\}/.exec(css) || [])[1] || "";
  check("(4) the chip is quiet: small regular type, no fill, a squarish border and no color of its own", /border-radius:3px/.test(edge) && /background:none/.test(rule) && /font-weight:400/.test(rule) && /var\(--border-strong\)/.test(edge) && !/#[0-9a-f]{3}/i.test(rule + edge) && !/ccol-chip-(ic|cx|pr|sa|other)/.test(css), rule);
  check("(4) \u2b50 a chip is 24 pixels tall to press, its thin edge drawn inside, and the edge never takes the press", /line-height:24px/.test(rule) && /inset:2px 0/.test(edge) && /pointer-events:none/.test(edge), [rule, edge]);
  check("(4) a path with no filter of its own is plain text and keeps the same edge", /\.ccol-chip::after\{/.test(css) && !/a\.ccol-chip::after/.test(css));
  check("(4) only a chip that opens something is underlined on hover", /a\.ccol-chip:hover\{text-decoration:underline;\}/.test(css) && !/[^a]\.ccol-chip:hover/.test(css));
  const wrap = (css.match(/\.ccol-tagged,\.ccol-chips\{[^}]*\}/) || [""])[0];
  check("(4) ⭐ title and chips share one box that wraps, so on a phone the chips go under the title", /display:flex/.test(wrap) && /flex-wrap:wrap/.test(wrap) && r2.querySelector(".ccol-tagged > .ccol-item-btn") !== null && r2.querySelector(".ccol-tagged > .ccol-chips") !== null, wrap);
  check("(4) a chip in focus shows a ring", /\.ccol-chip:focus-visible\{outline:2px solid/.test(css));

  console.log((n - bad) + "/" + n + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
