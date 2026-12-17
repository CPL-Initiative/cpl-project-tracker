// CPL Implementation Funding tab — the approved table header (Sam, 2026-12-16, S823: "mock looks great! maybe no bold
// on headers"; built S827).
//
// Guards:
//   (1) the institution table's own header row takes the approved look: centered, the light blue band, dark blue words
//       at normal weight, gray lines, scoped to `.cplfund-table > thead > tr > th` so the tables nested in a detail
//       row keep their own headers;
//   (2) a column sorts in three presses: its first direction, the other, then the order the table opens in
//       (institution, A to Z); the institution column keeps two presses, since its own order is one of them;
//   (3) aria-sort sits on the sorted header only, with one arrow hidden from a screen reader.
// jsdom has no layout: the look itself is for the browser and `npm run a11y`.
//
// Run from repo root: `npm test` (or `node tests/cpl_funding_table_headers.test.js`).
const { consumerSrc, check, freshDom, boot, finish } = require("./lib/cpl_funding_harness.js");

check("(1) the approved header on the institution table's own header row, no raw hex",
  /"\.cplfund-table > thead > tr > th \{ background: var\(--lib-head-bg\); color: var\(--seal-blue-text\); font-weight: 400; text-align: center; border-left: 1px solid var\(--border\); border-right: 1px solid var\(--border\); \}"/.test(consumerSrc));

{
  const { window } = freshDom();
  const doc = boot(window);
  const T = window.CPL_FUNDING_TAB;
  T.render();
  const th = (k) => doc.querySelector('#cplFundTable th[data-sort="' + k + '"]');
  const sorted = () => Array.from(doc.querySelectorAll("#cplFundTable th[data-sort]")).filter((h) => h.getAttribute("aria-sort") !== "none").map((h) => h.getAttribute("data-sort"));
  check("(2) the table opens on institution, A to Z", T._state.sortKey === "college" && T._state.sortDir === 1 && th("college").getAttribute("aria-sort") === "ascending");
  const k = th("current_total") ? "current_total" : Array.from(doc.querySelectorAll("#cplFundTable th[data-sort]")).map((h) => h.getAttribute("data-sort")).filter((x) => x !== "college")[0];
  th(k).click();
  check("(2) first press: the column's first direction (a figure: high to low)", T._state.sortKey === k && T._state.sortDir === -1 && th(k).getAttribute("aria-sort") === "descending", k);
  check("(3) one sorted header, one arrow hidden from a screen reader", sorted().join() === k && th(k).querySelectorAll(".arr[aria-hidden=true]").length === 1
    && doc.querySelectorAll("#cplFundTable thead .arr").length === 1);
  th(k).click();
  check("(2) second press: the other direction", T._state.sortKey === k && T._state.sortDir === 1 && th(k).getAttribute("aria-sort") === "ascending");
  th(k).click();
  check("(2) third press: the order the table opens in, institution A to Z", T._state.sortKey === "college" && T._state.sortDir === 1
    && th("college").getAttribute("aria-sort") === "ascending" && th(k).getAttribute("aria-sort") === "none");
  th("college").click();
  check("(2) the institution column: Z to A", T._state.sortKey === "college" && T._state.sortDir === -1);
  th("college").click();
  check("(2) and back to A to Z on its second press", T._state.sortKey === "college" && T._state.sortDir === 1);
}

finish();
