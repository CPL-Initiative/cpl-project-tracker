/* A list opened from a card keeps its place when a late read draws the page again (issue #5859, 2026-12-30).
   WHAT THIS GUARDS: each drawing used to put every card back closed, read the widths, then open the numbers. The browser took its bearings
   in that closed instant and moved the page down by the cards' height, once a late read, so 15 of 63 links ended with their heading
   above the screen.
     (C) no width is read while a card that showed its numbers stands closed, and the rows keep their heights;
     (H) the list's heading stands after a drawing where it stood before it, once the reader is past the cards, and only then. */
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAGE = process.env.CCOL_PAGE || path.join(ROOT, "commons_canonical_lists.js");   /* another copy of the page, to see the test fail on it */
const results = [], check = (name, ok, seen) => results.push([name, !!ok, seen]);

(async function () {
  const w = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/courses", runScripts: "dangerously" }).window;
  const store = { cpl_team_pass: "phrase" };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (store[k] == null ? null : store[k]), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { store[k] = null; } }, configurable: true });
  w.fetch = (url) => {
    const p = String(url).replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0];
    const t = !/supabase/.test(url) && fs.existsSync(path.join(ROOT, p)) ? read(p) : null;
    return Promise.resolve({ ok: t != null, status: t == null ? 404 : 200, headers: { get: () => null }, text: () => Promise.resolve(t || ""), json: () => (t == null ? Promise.reject(new Error("404")) : Promise.resolve(JSON.parse(t))) });
  };
  /* A screen for a page that has none: each card is 300 px wide in one row, and the heading stands where the test puts it. */
  let closed = 0, reads = 0, tops = [], y = 0;
  const moves = [];
  Object.defineProperty(w.HTMLElement.prototype, "offsetWidth", { configurable: true, get() {
    if (!this.classList.contains("ccol-lc")) return 0;
    reads++; if (!this.querySelector(".ccol-keys")) closed++;
    return 300;
  } });
  w.Element.prototype.getBoundingClientRect = function () { const t = this.id === "ccol-panel-h" && tops.length ? tops.shift() : 0; return { top: t, bottom: t + 20, left: 0, right: 0, width: 0, height: 20 }; };
  Object.defineProperty(w, "scrollY", { configurable: true, get: () => y });
  Object.defineProperty(w, "innerHeight", { configurable: true, value: 900 });
  w.scrollBy = (x, by) => moves.push(by);

  const s = w.document.createElement("script"); s.textContent = fs.readFileSync(PAGE, "utf8"); w.document.body.appendChild(s);
  const $ = (q) => w.document.querySelector(q), $$ = (q) => Array.from(w.document.querySelectorAll(q)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), "courses");
  for (let i = 0; i < 400 && !$("#commons-root .ccol-table tbody tr"); i++) await wait(5);
  /* Any press that draws the page: the header of a column sorts the list. */
  const draw = () => { const was = $("#ccol-panel-h"), b = $("#commons-root .ccol-table thead button"); b.click(); return $("#ccol-panel-h") !== was; };

  check("(C) every card starts closed", $$(".ccol-lc").length > 5 && !$$(".ccol-keys").length, $$(".ccol-lc").length + " cards");
  $("#ccol-keys-all").click();
  const cards = $$(".ccol-lc").length, rows = $(".ccol-tabs").style.gridTemplateRows;
  check("(C) Show numbers opens them all", $$(".ccol-lc .ccol-keys").length === cards && rows === "1fr", $$(".ccol-lc .ccol-keys").length + " of " + cards + ", rows " + rows);
  closed = reads = 0;
  check("(C) a press on a column's header draws the page again", draw());
  check("(C) no width is read while a card stands closed", reads > 0 && closed === 0, closed + " of " + reads + " reads");
  check("(C) every card still shows its numbers, once", $$(".ccol-lc .ccol-keys").length === cards && $$('.ccol-lc[data-open="true"]').length === cards);
  check("(C) the rows keep their heights", $(".ccol-tabs").style.gridTemplateRows === rows, $(".ccol-tabs").style.gridTemplateRows);
  $("#ccol-keys-all").click(); draw();
  check("(C) Hide numbers stays hidden after a drawing", !$$(".ccol-keys").length && $(".ccol-tabs").style.gridTemplateRows === "auto", $$(".ccol-keys").length + " showing");

  const place = (at, before, after) => { y = at; tops = [before, after]; moves.length = 0; draw(); return moves.join(","); };
  let m = place(1305, 16, 487);
  check("(H) the heading goes back to its place when what stands above it grew", m === "471", m);
  m = place(1305, 16, -455);
  check("(H) and when it shrank", m === "-471", m);
  m = place(1305, 16, 16);
  check("(H) nothing moves when nothing changed", m === "", m);
  m = place(0, 16, 487);
  check("(H) a reader at the top of the page is never moved", m === "", m);
  m = place(300, 700, 1171);
  check("(H) nor one still reading the cards", m === "", m);

  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (!r[1] && r[2] !== undefined ? "  [" + r[2] + "]" : "")));
  console.log(results.length - bad.length + "/" + results.length);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
