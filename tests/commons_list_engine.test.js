// What every Commons List does, whichever list draws it (commons_list.js). These rules were held only by the tests of the
// Exhibits tab's List, which left on December 27, 2026 (Commons retirement plan, item 12, part 4), so they moved here, onto
// the Programs List (tests/commons_list_harness.js). Guards:
//   (1) a header sorts its column, low to high, then high to low, blanks last; Shift and a press adds a level, and the line
//       names the levels in order; Clear the sort returns to the list's own order (Sam, 2026-11-01: "good ol' Excel");
//   (2) every column has its own labelled filter, which narrows to its matches and keeps focus;
//   (3) the spreadsheet carries the rows shown, every column, the row's key first, in a reader's words where the list has
//       some and left out where the title says it; a comma or a quote is quoted;
//   (4) the list opens one line a cell with the full text on hover; Wrap text wraps every field and says so;
//   (5) every header carries a labelled separator the arrow keys move, and the widths last the visit; on a phone the fixed
//       layout stays, so a dragged width applies, and the grip takes the finger (Sam, 2026-11-01: "trying to resize the
//       first column but not having luck");
//   (6) a ticked row is counted beside the table;
//   (7) a cell opens its details under the row, and says so;
//   (8) a title opens the row's panel beside the table: it says so, focus goes to the panel's bar, another title swaps it,
//       and Close and Escape shut it with focus back on the title;
//   (9) the panel's trail: CPL Commons, the list, the open filter, the row (Sam, 2026-11-08); the list's name, or the
//       filter's, is the way back, and it keeps the filter.
// Run from repo root: `npm test` (or `node tests/commons_list_engine.test.js`).
const H = require("./commons_list_harness.js");
const results = [];
function check(n, ok, why) { results.push([n, !!ok, why]); }
const txt = H.txt;
const WELD = "Welding Technology", NURSE = "Nursing", ACCT = 'Accounting, "Basic"';

(async function () {
  let t = H.boot(); await t.boot();
  const $ = (id) => t.d.getElementById("prl-" + id);
  const all = (sel) => Array.from(t.d.querySelectorAll(sel));
  const rows = () => all(".prl-table tbody tr").filter((r) => r.querySelector("td.prl-title"));
  const names = () => rows().map((r) => txt(r.querySelector("td.prl-title"))).join(" | ");
  const word = (w) => all("button").find((b) => txt(b) === w);
  const head = (h) => all(".prl-sort").find((b) => txt(b).indexOf(h) === 0);
  const put = async (node, v) => { node.value = v; node.dispatchEvent(new t.w.Event("input")); await H.settle(); };
  const press = async (node, opts) => { node.dispatchEvent(new t.w.MouseEvent("click", Object.assign({ bubbles: true }, opts || {}))); await H.settle(); };
  const S = () => t.list().state();

  // (1)
  check("(1) the list opens on its own order, the title A to Z", names() === [ACCT, NURSE, WELD].join(" | "), names());
  await press(head("Units"));
  check("(1) ⭐ a header sorts its column, low to high, blanks last, and says so", names() === [WELD, ACCT, NURSE].join(" | ")
    && /low to high/.test(txt(head("Units"))) && head("Units").closest("th").getAttribute("aria-sort") === "ascending", names());
  await press(head("Units"));
  check("(1) a second press reverses it, blanks still last", names() === [ACCT, WELD, NURSE].join(" | ") && head("Units").closest("th").getAttribute("aria-sort") === "descending", names());
  await press(head("College"));
  await press(head("Units"), { shiftKey: true });
  check("(1) ⭐ Shift and a press adds a second level, and the line names both in order", S().sort.length === 2
    && /Sorted by College, A to Z, then Units, low to high/.test(txt($("sortline"))) && /\(2\)/.test(txt(head("Units"))), txt($("sortline")));
  await press(word("Clear the sort"));
  check("(1) Clear the sort returns to the list's own order", S().sort.length === 1 && S().sort[0].col === 0 && names() === [ACCT, NURSE, WELD].join(" | "));

  // (2) (3)
  const cols = head("Program").closest("tr").querySelectorAll("th.prl-hd").length;
  check("(2) every column has its own labelled filter", all(".prl-cfin").length === cols && cols === 9 && $("cf-1").getAttribute("aria-label") === "Filter College");
  await put($("cf-1"), "cerritos");
  check("(2) ⭐ a column filter narrows to its matches and keeps focus", names() === NURSE && t.d.activeElement && t.d.activeElement.id === "prl-cf-1", names());
  const csv = t.list().csv(t.list().rows());
  check("(3) ⭐ the spreadsheet carries the rows shown, every column, the key first", /^\ufeffCOCI control number,Program,College,Control number,Award/.test(csv)
    && csv.trim().split("\r\n").length === 2 && /\r\n10003,Nursing,Cerritos College/.test(csv), csv);
  check("(3) the Download word names the count", !!word("Download these 1 as a spreadsheet"));
  await put($("cf-1"), "");
  check("(3) a comma or a quote in a value is quoted", t.list().csv(t.list().rows()).indexOf('10002,"Accounting, ""Basic""",') > -1);
  const sheetOf = (noun, more) => t.w.CPL_COMMONS_LIST.create(Object.assign({ prefix: "zz-", noun: noun, state: () => ({}), rows: () => [], render: () => {}, key: (r) => "in:" + r.no,
    title: (r) => r.t, cols: () => [{ h: "Name", v: (r) => r.t }] }, more)).csv([{ no: "07", t: "One" }]);
  check("(3) ⭐ a list may give its key in a reader's words, or leave it out where the title says it", sheetOf({ keyHeader: "Number" }, { keyOut: (r) => r.no }) === "\ufeffNumber,Name\r\n07,One\r\n"
    && sheetOf({ keyHeader: "" }) === "\ufeffName\r\nOne\r\n" && sheetOf({ keyHeader: "Number" }) === "\ufeffNumber,Name\r\nin:07,One\r\n", [sheetOf({ keyHeader: "Number" }, { keyOut: (r) => r.no }), sheetOf({ keyHeader: "" })]);

  // (4) (5)
  const table = () => t.d.querySelector(".prl-table");
  check("(4) ⭐ the list opens one line a cell, the full text on hover", table().classList.contains("prl-nowrap") && $("wrap").getAttribute("aria-pressed") === "false"
    && rows()[0].children[2].getAttribute("title") === txt(rows()[0].children[2]));
  await press($("wrap"));
  check("(4) Wrap text wraps every field and says it is on", !table().classList.contains("prl-nowrap") && $("wrap").getAttribute("aria-pressed") === "true");
  const css = txt($("css")), min = /--prl-minw:(\d+)px/.exec(table().getAttribute("style") || "");
  check("(4) the table's least width comes from its columns, and the styles read it", !!min && +min[1] >= 1000 && /min-width:var\(--prl-minw,/.test(css), table().getAttribute("style"));
  check("(4) no raw hex in the engine's styles", css.length > 2000 && !/#[0-9a-fA-F]{3,6}\b/.test(css));
  const colWidth = () => all(".prl-table col")[2].style.width;   /* the select box, Program, then College */
  const key = (id, k) => $(id).dispatchEvent(new t.w.KeyboardEvent("keydown", { key: k, bubbles: true }));
  check("(5) every header carries a labelled resize separator", all(".prl-grip[role=separator]").length === cols && $("grip-1").getAttribute("aria-label") === "Resize College"
    && $("grip-1").getAttribute("tabindex") === "0");
  key("grip-1", "ArrowRight");
  const wide = S().widths && S().widths[1];
  key("grip-1", "ArrowRight");
  check("(5) ⭐ the arrow keys widen a column by a step and fix the widths in pixels", wide > 0 && S().widths[1] - wide === 24
    && colWidth() === S().widths[1] + "px", JSON.stringify(S().widths) + " / " + colWidth());
  key("grip-1", "Home");
  check("(5) Home narrows it to the least", S().widths[1] === 48);
  await press($("wrap"));
  check("(5) the widths survive a repaint this visit", colWidth() === "48px");

  const engine = require("fs").readFileSync("commons_list.js", "utf8");
  check("(5) ⭐ a phone keeps the fixed table layout, so a dragged width applies",
    !/max-width:560px\)\{\.prl-table\{[^}]*table-layout:auto/.test(css) && /\.prl-table\{[^}]*table-layout:fixed/.test(css));
  check("(5) the grip sits inside its header and takes the finger", /\.prl-grip\{[^}]*right:0;[^}]*touch-action:none/.test(css)
    && /setPointerCapture/.test(engine) && /pointercancel/.test(engine));

  // (6) (7)
  const clear = () => { const b = $("selclear"); return !!b && b.style.display !== "none"; };
  check("(6) with no row ticked nothing offers to clear the selection", !!$("selclear") && !clear());
  all("input[type=checkbox]").find((b) => b.getAttribute("aria-label") === "Select " + NURSE).click(); await H.settle();
  check("(6) a ticked row is counted beside the table", /^1 selected/.test(txt($("selcount"))), txt($("selcount")));
  check("(6) ⭐ a ticked row brings Clear the selection", clear() && txt($("selclear")) === "Clear the selection");
  await press($("selclear"));
  check("(6) its press clears the count, takes the word away and leaves the keyboard on its neighbor", !txt($("selcount")) && !clear() && t.d.activeElement === $("wrap"), txt($("selcount")));
  all("input[type=checkbox]").find((b) => b.getAttribute("aria-label") === "Select " + NURSE).click(); await H.settle();
  const cell = all(".prl-open").find((b) => /^College: Cerritos College/.test(b.getAttribute("aria-label")));
  await press(cell);
  check("(7) ⭐ a cell opens its details under the row, and says so", /College/.test(txt(t.d.querySelector(".prl-drawer"))) && /Cerritos College/.test(txt(t.d.querySelector(".prl-drawer")))
    && !!t.d.querySelector('.prl-open[aria-expanded="true"]'), txt(t.d.querySelector(".prl-drawer")));

  // (8)
  t = H.boot(); await t.boot();
  const title = (w) => all("td.prl-title .prl-open").find((b) => txt(b) === w);
  const focused = () => t.d.activeElement;
  check("(8) the row's title is the panel's control, closed", title(WELD).getAttribute("aria-expanded") === "false" && title(WELD).getAttribute("aria-controls") === "prl-panel"
    && /open its panel$/.test(title(WELD).getAttribute("aria-label")), title(WELD).outerHTML);
  let p = await t.panel(WELD);
  check("(8) ⭐ pressing it opens the panel beside the table, with no drawer", !!p && p.tagName === "ASIDE" && !!t.d.querySelector(".prl-split .prl-wrap") && !t.d.querySelector(".prl-drawer"));
  check("(8) focus moves to the panel's bar, which names the row", focused() && focused().id === "prl-panel-t" && txt(focused()) === "Program: " + WELD);
  check("(8) the title now says it closes the panel", /close its panel$/.test(title(WELD).getAttribute("aria-label")));
  await t.panel(NURSE);
  check("(8) another title swaps the panel", txt($("panel-t")) === "Program: " + NURSE && t.d.querySelectorAll("#prl-panel").length === 1);
  await press(Array.from($("panel").querySelectorAll("button")).find((b) => txt(b) === "Close"));
  check("(8) ⭐ Close shuts it and returns focus to the row's title", !$("panel") && focused() && txt(focused()) === NURSE);
  await t.panel(WELD);
  $("panel").dispatchEvent(new t.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await H.settle();
  check("(8) Escape shuts it too", !$("panel") && focused() && txt(focused()) === WELD);

  // (9)
  await t.panel(WELD);
  const trail = () => $("panel").querySelector("nav[aria-label='Trail']");
  const ways = () => Array.from(trail().querySelectorAll("button"));
  check("(9) ⭐ the panel opens on its trail", !!trail() && txt(trail()) === "CPL Commons / Program Requirements / " + WELD && !!trail().querySelector("a[href='#commons']"), trail() && txt(trail()));
  const here = trail().querySelector("[aria-current='page']");
  check("(9) the row's crumb is the current page and no control", !!here && here.tagName === "SPAN" && txt(here) === WELD);
  check("(9) the list's name is the way back to it", ways().map(txt).join("|") === "Program Requirements");
  await press(ways()[0]);
  check("(9) the way back shuts the panel and puts focus on the row", !$("panel") && focused() && txt(focused()) === WELD);
  t = H.boot({ hash: "#program-requirements/list/fail" }); await t.boot();
  await t.panel(NURSE);
  check("(9) ⭐ under a filter the trail names it, and the filter is the way back", ways().length === 1 && txt(trail()).split(" / ").length === 4 && txt(trail()).split(" / ")[2] === txt(ways()[0])
    && /Fail a machine check/.test(txt(ways()[0])), trail() && txt(trail()));
  await press(ways()[0]);
  check("(9) the way back keeps the filter", S().f === "fail" && !$("panel") && names() === NURSE, names());
  H.report(results);
})().catch((e) => { console.error(e); process.exit(1); });
