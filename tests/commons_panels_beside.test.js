// Every sidebar opens beside the view, never over it (Sam, 2026-11-23), starts below COBI's header bar, and a resize
// stops where 360px of the view is left (Sam, 2026-11-24); below 900px a panel may cover the view.
//
// WHAT THIS GUARDS:
//   (1) the course hand-over panel (commons_handover.js) starts below the header, not over it;
//   (2) from 900px up the page gives up the panel's width (--cho-pw, a margin in the stylesheet) and takes it back on Close;
//   (3) a drag or the arrow keys stop where 360px of the view is left; Home returns the panel's own width;
//   (4) the Commons List panel (commons_list.js) caps its resize at its row's width less 360px;
//   (5) the hand-over panel covers the view where its minimum would leave under 360px of it;
//   (6) the List panel's row stacks where its width less the panel's minimum leaves under 360px of list;
//   (7) the List's split row re-stacks through a ResizeObserver when something other than the window narrows it.
//
// Run from repo root: `npm test` (or `node tests/commons_panels_beside.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const HO = fs.readFileSync("commons_handover.js", "utf8");
function rect(o) { return Object.assign({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }, o); }

const dom = new JSDOM('<!DOCTYPE html><body><div class="header"></div><div id="tab-commons"><div class="cmn-page cmf-page"></div></div></body>',
  { runScripts: "outside-only", pretendToBeVisual: true, url: "https://example.org/#commons" });
const w = dom.window, d = w.document;
Object.defineProperty(w, "innerWidth", { configurable: true, writable: true, value: 1280 });
d.querySelector(".header").getBoundingClientRect = () => rect({ bottom: 64, height: 64, width: 1280 });
d.querySelector(".cmf-page").getBoundingClientRect = () => rect({ left: 240, width: 1040 });
w.fetch = () => new Promise(() => {});
w.eval(HO);
const H = w.CPL_HANDOVER, host = d.getElementById("tab-commons");
const list = [{ control_number: "CCC000111", course: "BIOL 1", title: "General Biology", college: "Example College", college_slug: "example" }];
H.panel.set(list, { host });
check("(1) the module exports the panel", !!(H && H.panel && H.panel.open));
H.panel.open("CCC000111");
const panel = d.getElementById("cho-panel");
check("(1) the panel opens", panel && !panel.hasAttribute("hidden"));
check("(1) the panel starts below the header bar", panel.style.top === "64px", panel.style.top);
check("(2) the page gives up the panel's width", host.style.getPropertyValue("--cho-pw") === "476px", host.style.getPropertyValue("--cho-pw"));
check("(2) the stylesheet turns --cho-pw into the page's margin from 900px up",
  /@media \(min-width: 900px\) \{ \.cho-open \.cmf-page, \.cho-open \.ccol \{ margin-right:var\(--cho-pw/.test(HO));
check("(2) no rule lays the panel over the page by padding alone", !/padding-right:calc\(var\(--cho-pw/.test(HO));
const grip = d.getElementById("cho-grip");
// 1280 wide, the view starting at 240: the panel may take 1280 - 240 - 360 = 680.
check("(3) the grip names the cap that leaves 360px of the view", grip.getAttribute("aria-valuemax") === "680", grip.getAttribute("aria-valuemax"));
for (let i = 0; i < 20; i++) grip.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
check("(3) the arrow keys stop at the cap", panel.style.width === "680px" && host.style.getPropertyValue("--cho-pw") === "680px", panel.style.width);
grip.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Home", bubbles: true }));
check("(3) Home returns the panel's own width", panel.style.width === "476px", panel.style.width);
w.innerWidth = 1000; w.dispatchEvent(new w.Event("resize"));
check("(3) a narrower window narrows the panel to leave 360px", panel.style.width === "400px", panel.style.width);
/* (5) COBIx on #4336 (S781): from 900px up, where the panel's minimum would leave the view under 360px (a 900px
   window with a 260px left column), the panel covers the view as below 900px: the page keeps its full width. */
w.innerWidth = 900; d.querySelector(".cmf-page").getBoundingClientRect = () => rect({ left: 260, width: 640 });
w.dispatchEvent(new w.Event("resize"));
check("(5) where the minimum cannot fit beside the view, the page gives up no width", host.style.getPropertyValue("--cho-pw") === "0px", host.style.getPropertyValue("--cho-pw"));
check("(5) and the panel keeps a usable width over it", parseInt(panel.style.width, 10) >= 360 && parseInt(panel.style.width, 10) <= 876, panel.style.width);
w.innerWidth = 1000; d.querySelector(".cmf-page").getBoundingClientRect = () => rect({ left: 240, width: 1040 });
w.dispatchEvent(new w.Event("resize"));
check("(5) a window that fits again lays the panel beside the view", host.style.getPropertyValue("--cho-pw") === "400px", host.style.getPropertyValue("--cho-pw"));
H.panel.close();
check("(2) Close gives the page its width back", !host.classList.contains("cho-open") && host.style.getPropertyValue("--cho-pw") === "");

// (4) the Commons List panel's cap, read from the source (its panel is drawn deep inside a list view).
const LIST = fs.readFileSync("commons_list.js", "utf8");
check("(4) the list panel's resize is capped by panelMax", /Math\.min\(cap, Math\.round\(w\)\)/.test(LIST) && /function panelMax\(aside\)/.test(LIST));
check("(4) the cap leaves VIEW_MIN = 360 of the list", /VIEW_MIN = 360/.test(LIST) && /rw - VIEW_MIN/.test(LIST));

// (6) COBIx on #4336 (S782): the List panel sits in a flex row beside the table. From 900px up, where the row less the
// panel's minimum (300) would leave under 360px of list, the row stacks (cl-cover): the panel takes the full row width
// and the grip hides, the rule below 900px shares. A wide row stays side by side.
check("(6) the stacked row shares the below-900px rule",
  /"@media \(max-width: 900px\)\{" \+ coverCss\(""\) \+ "\}", coverCss\("\." \+ P \+ "cover > "\)/.test(LIST));
const LD = new JSDOM('<!doctype html><html><head></head><body><div id="mount"></div></body></html>', { runScripts: "outside-only", pretendToBeVisual: true });
const lw = LD.window, ld = lw.document;
Object.defineProperty(lw, "innerWidth", { configurable: true, writable: true, value: 1280 });
lw.eval(LIST);
const lstate = { panel: "Alpha" }, lrows = [{ ut: "Alpha" }, { ut: "Bravo" }];
let lapi = null;
function lrender() { const m = ld.getElementById("mount"); m.innerHTML = ""; lapi.render(m); }
lapi = lw.CPL_COMMONS_LIST.create({ state: () => lstate, rows: () => lrows, render: lrender,
  cols: () => [{ h: "Name", w: 30, v: (r) => r.ut }], filters: [["", "All"]], panel: { body: (r) => [r.ut + " detail"] } });
lrender();
const split = ld.querySelector(".cl-split");
check("(6) an open panel sits in the split row", !!(split && split.querySelector(".cl-panel")));
function rowAt(width) { split.getBoundingClientRect = () => rect({ width }); lw.dispatchEvent(new lw.Event("resize")); }
rowAt(640);
check("(6) at a 1280px window, a 640px row (under 300 + 360) stacks", split.classList.contains("cl-cover"), split.className);
rowAt(1040);
check("(6) a 1040px row keeps the panel beside the list", !split.classList.contains("cl-cover"), split.className);
rowAt(660);
check("(6) a row of exactly 300 + 360 stays beside", !split.classList.contains("cl-cover"), split.className);

// (7) COBIx on #4369 (S782): a row narrowed with no window resize (the hand-over panel opening beside the page)
// re-stacks through a ResizeObserver, and a redraw leaves the observer holding only the live row.
const RD = new JSDOM('<!doctype html><html><head></head><body><div id="mount"></div></body></html>', { runScripts: "outside-only", pretendToBeVisual: true });
const rw7 = RD.window, rd7 = rw7.document;
Object.defineProperty(rw7, "innerWidth", { configurable: true, writable: true, value: 1280 });
const observed = new Set(); let roCb = null;
rw7.ResizeObserver = function (cb) { roCb = cb; this.observe = (n) => observed.add(n); this.unobserve = (n) => observed.delete(n); };
rw7.eval(LIST);
const rstate = { panel: "Alpha" }, rrows = [{ ut: "Alpha" }];
let rapi = null;
function rrender() { const m = rd7.getElementById("mount"); m.innerHTML = ""; rapi.render(m); }
rapi = rw7.CPL_COMMONS_LIST.create({ state: () => rstate, rows: () => rrows, render: rrender,
  cols: () => [{ h: "Name", w: 30, v: (r) => r.ut }], filters: [["", "All"]], panel: { body: (r) => [r.ut + " detail"] } });
rrender();
let split7 = rd7.querySelector(".cl-split");
check("(7) the split row is observed", observed.has(split7) && observed.size === 1, observed.size);
split7.getBoundingClientRect = () => rect({ width: 600 });
roCb([{ target: split7 }]);
check("(7) a row narrowed with no window resize stacks", split7.classList.contains("cl-cover"), split7.className);
split7.getBoundingClientRect = () => rect({ width: 1040 });
roCb([{ target: split7 }]);
check("(7) widened again, the panel returns beside the list", !split7.classList.contains("cl-cover"), split7.className);
rrender();
split7 = rd7.querySelector(".cl-split");
check("(7) after a redraw the observer holds only the live row", observed.size === 1 && observed.has(split7), observed.size);

let failed = 0;
results.forEach(([name, ok, why]) => { if (!ok) failed++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "\n       " + String(why).slice(0, 300))); });
console.log("\n" + (results.length - failed) + "/" + results.length + " checks passed");
process.exit(failed ? 1 : 0);
