// COBI's front (cobi_front.js; docs/plans/cobi_front_end_live_build.md, pull requests 2 to 4).
//
// The real page, index.html, with the real scripts that own its header, menu, sites, sign-in and search, on made-up
// figures. What only a browser can see (contrast over the sky, sizes, sideways scroll) is measured by the cobi-front
// targets of `npm run a11y`, which also run tests/cobi_front_still.js and tests/cobi_front_contrast.js.
//
// Guards:
//   A. The switch: on for everyone; ?front=old holds for the visit and leaves the page exactly as it was; never inside a
//      frame; the accessibility sweep measures that front; a link someone holds, and the one a sign-in email carries,
//      opens its view; a failure while drawing puts the whole old front back.
//   B. The menu: every view of the old menu is in the new one under the same name, address and group, in the same order,
//      in the code's arrangement and in one from Admin; signed out and signed in; a site's own filter; a view with no
//      written line shows by name; every view opens from the new menu and from its old address; no new tab that was not
//      one before.
//   C. The controls are moved, never copied: one of each, with its id, and it still works. Beside an open side panel the
//      band stays whole and the panel starts under it; on a phone, what a view keeps at the foot of the window stands on
//      the four words there.
//   D. The figures: read from the page, a missing one left out and never zero, a count under ten never written out, the
//      three at one size, goals from the workplan, the average for each student from the figures above it, changes and
//      growth like with like, and no funding figure.
//   E. This week in the colleges, in the header: both dates, no list of colleges with nothing, one sentence at a time and
//      seven seconds each. It waits under the pointer and the keyboard, after Pause, in a browser tab out of sight, while a
//      panel is open and for a reader who asked for less motion, and Next works in each. The colleges it names are lit on
//      the range and no other, none is written there twice, a name in the way steps back, and the names of neighbors share the
//      sky with each thread over its own mountain. Only Next is announced. See all lists every line. Without news the header is
//      as it was; the section below the figures is gone. The room is kept from the start. Where it stands, and that nothing
//      moves when it turns, is measured in a browser (the cobi-front targets).
//   F. The keyboard and the addresses: the ridges walk by arrow key, Escape gives focus back, each part of Today opens
//      from a link, and the search box finds every view and every college.
//   G. The files: both pages alike, the script and the icon in place, every color a token, no word in capitals, no
//      internal name on the page.
//   H. The first moments: until the scripts have arrived, the sky, the logo and the three figures stand still, with nothing
//      that acts; the front takes them away as it draws, and so does a failure. That none of it moves is measured in a
//      browser (tests/cobi_front_still.js).
//   I. On view: the places the wall shows by default, CPL Pathways in the large window, with SkyView in the menu and the
//      search box and not here; full rows for any number of places; the picture of every view that has one on file; a line
//      for every view, a noun phrase, and each name and line above its picture; and nothing a site or a person cannot open.
//      A choice saved on the Admin tab takes the default's place, the wall waits for it unseen, and what that tab's card
//      shows is what is sent and what hangs.
//   I. CPL Pathways' card: one featured program at a time, eight seconds each, its picture and its words together. It waits
//      for all that this week in the colleges waits for, and while it is out of sight; the two never turn within a second of
//      each other. A picture is asked for when it is the next one, and never shown before it is in. The program's words open
//      its own page, as a student has it, which is followed here in CPL Pathways itself; the card's name opens the front
//      page of every pathway. Where the names stand on each window is measured in a browser (the cobi-front targets).
//   I. How the range is shown: every college's name once, on its rock and clear of its neighbor, ten pixels and eleven on a
//      phone; bars by district and college in one row, the three of a college nested on one zero line, both kinds of units
//      on one scale, at least a pixel for anything above zero, every edge on a whole dot, each 3 to 1 on the sky; the
//      outline, the details, the arrow keys and Escape the same in both; back again is today's view, mark for mark, the
//      marks beside the figures included; a narrow window swipes inside the range; the mountains themselves turn into the
//      bars, at once for a reader who asked for less motion; nothing kept.
//
// Run: node tests/cobi_front.test.js
const fs = require("fs");
const vm = require("vm");
const { JSDOM, VirtualConsole } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (f) => fs.readFileSync(f, "utf8");
const SOURCE = read("cobi_front.js"), PAGE = read("index.html"), RIDGES = JSON.parse(read("cobi_front/ridges.json"));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ── made-up figures ──
const COLLEGES = RIDGES.colleges.map((r) => r[0]);
const [NONE, TWO, SEVEN, BARE, BIG] = COLLEGES;   // the first five from north to south, each with its own case below
const ROWS = COLLEGES.map((college, i) => ({ college, students: 200 + i, eligible_units: 1000 + i, transcribed_units: 500 + i }));
Object.assign(ROWS[0], { students: 0, eligible_units: 0, transcribed_units: 0 });
Object.assign(ROWS[1], { students: "<2", eligible_units: 12, transcribed_units: 12 });
Object.assign(ROWS[2], { students: 7, eligible_units: 60, transcribed_units: 60 });
Object.assign(ROWS[3], { students: 254, eligible_units: 4, transcribed_units: 0 });
Object.assign(ROWS[4], { students: 9000, eligible_units: 80000, transcribed_units: 70000 });
const DATA = {
  data_as_of: "December 28, 2026 at 6:43 AM PT",
  kpis: {
    cumulative_students: { value: "65,000" }, eligible_units: { value: "300,000" }, transcripted_units: { value: "150,000" },
    estimated_savings: { value: "$486M" }, twenty_year_impact: { value: "$1.98B" }, active_colleges: { value: "110" }, articulation_colleges: { value: "106" },
    statewide_exhibits: { value: "159" }, map_exhibits: { value: "2,954" }, pathways_with_cpl: { value: "2,663" },
    apprenticeship_sprint: { value: "992", sub: "Apprentices in MAP, goal 10,000 for 2026-27" }, veteran_sprint: { value: "93" }
  },
  workplan_goals: [{ id: "3.1", years: ["2028-29", "2029-30"], goal: [196000, 250000] }, { id: "3.2", years: ["2028-29", "2029-30"], goal: [450000, 750000] }]
};
const PATH = { currentYear: 2026, goal: { target: 250000, total: [[2025, 38000], [2026, 65000], [2030, 250000]] }, stretch: { target: 500000, total: [[2025, 38000], [2026, 65000], [2030, 500000]] } };
const past = (date, students, more) => Object.assign({ date, students, eligible_units: students * 4, transcribed_units: students * 2, savings_m: 300, year_impact_b: 1.5, active_colleges: 100, articulating_colleges: 100, ccc_exhibits: 150, common_titles: 2900, students_apprentice: 900, star_colleges: 90 }, more);
const HISTORY = [
  past("2026-06-01", 60000), past("2026-06-02", 50000), past("2026-08-06", 50100), past("2026-08-07", 48000), past("2026-08-08", 48100, { active_colleges: 103 }),
  past("2026-11-20", 61000), past("2026-12-20", 64000, { star_colleges: 93 }), past("2026-12-27", 64990), past("2026-12-28", 65000, { eligible_units: 300000, transcribed_units: 150000, savings_m: 486.2, year_impact_b: 1.98, active_colleges: 110, articulating_colleges: 106, star_colleges: 93, pathways_with_cpl: 2663 })
];
const WEEK = { as_of: "2026-12-28", since: "2026-12-20", moved: 4, students: [["Butte College", 118], ["Gavilan College", 27]], applied: [["Laney College", 1294]], transcribed: [], reached: [["Merritt College", 12]] };
// An arrangement from Admin: groups renamed, reordered and made new; views moved, renamed, hidden, kept for people who are signed in, or given to a site.
const row = (kind, key, more) => Object.assign({ kind, key, label: null, parent: null, sort_order: null, hidden: false, orgs: null, pinned: false, audience: "everyone", updated_at: "2026-12-01T00:00:00+00:00" }, more);
const ADMIN = [
  row("group", "funding", { sort_order: 0 }), row("group", "workplan", { label: "Plans & Measures", sort_order: 1 }), row("group", "field", { label: "Field Notes", sort_order: 2 }), row("group", "strategy", { sort_order: 3 }),
  row("tab", "vision-2030", { label: "Vision for 2030", parent: "field", sort_order: 0 }), row("tab", "cpl-news", { parent: "field", sort_order: 1 }),
  row("tab", "raci", { hidden: true }), row("tab", "budget", { audience: "signed_in" }), row("tab", "governance", { audience: "magic_link" }), row("tab", "tmc-builder", { orgs: ["gr"] })
];

// A made-up sign-in: the shape of the token a sign-in email's link carries, for a made-up person.
const part = (o) => Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const JWT = part({ alg: "HS256", typ: "JWT" }) + "." + part({ email: "curator@example.org", sub: "u1", user_metadata: { full_name: "Curator" } }) + ".c2ln";

// ── the page ──
const OWN = ["cpl_theme", "cobi_front", "quickstart", "cpl_session", "cobi_framed", "commons_addresses", "tabs", "path_chart", "nav_overlay", "nav_groups", "cobi_brand", "cobi_orgs", "team_phrase", "team_phrase_header", "reviewer_signin", "cobi_identity"].map((n) => n + ".js");
/* the page as it is served, without its style sheets and with the views other than Today emptied, so that it opens quickly */
const BODY = (function () {
  const dom = new JSDOM(PAGE.replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "")), d = dom.window.document;
  d.querySelectorAll(".cpl-tab-pane:not(#tab-dashboard)").forEach((n) => { const scripts = n.querySelectorAll("script[src]"); n.innerHTML = "<p>The view</p>"; n.append(...scripts); });
  d.querySelectorAll("#cplAnalyticsWrapper tbody").forEach((n) => { while (n.children.length > 3) n.lastElementChild.remove(); });
  const html = dom.serialize(); dom.window.close(); return html;
})();
async function open(o) {
  const errors = [], vc = new VirtualConsole(), files = Object.assign({ "cobi_front/ridges.json": RIDGES, "kpi_history.json": HISTORY, "kb/status/front_week.json": WEEK }, o.files);
  vc.on("jsdomError", (e) => { if (!/not implemented/i.test(e.message)) errors.push(String(e.detail && e.detail.stack || e.message).split("\n").slice(0, 2).join(" ")); });
  const own = (f) => "<script>" + (f === "cobi_front.js" ? (o.source || SOURCE) : read(f)).replace(/<\/script/gi, "<\\/script") + "</" + "script>";
  const html = (o.body ? o.body(BODY) : BODY).replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (m, a) => { const s = /src="([^"?]+)/.exec(a); return s && OWN.includes(s[1]) && !(o.without || []).includes(s[1]) ? own(s[1]) : ""; });
  const dom = new JSDOM(html, { url: "https://example.org/index.html" + (o.at || ""), runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    w.CPL_DATA = JSON.parse(JSON.stringify(o.data || DATA)); w.COLLEGE_ACTIVITY_DATA = JSON.parse(JSON.stringify(o.rows || ROWS)); w.CPL_PATH_D = PATH;
    w.fetch = (u) => {
      const f = String(u).split("?")[0];
      if (o.fails && f === o.fails) throw new Error("made up: " + f);
      const got = /\/cobi_nav$/.test(f) ? o.nav : files[f];
      return Promise.resolve(got ? { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(got))), text: () => Promise.resolve("") } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")), text: () => Promise.resolve("") });
    };
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = function () { w.scrolledTo = this.id; };
    Object.defineProperty(w.Element.prototype, "clientWidth", { get() { return 1440; } }); Object.defineProperty(w.Element.prototype, "clientHeight", { get() { return 628; } });
    if (o.before) o.before(w);
  } });
  const w = dom.window;
  await new Promise((ok) => { if (w.letGo || w.document.readyState === "complete") ok(); else w.addEventListener("load", ok); });   // a page held in H never says it is complete
  await wait(120);
  return { w, d: w.document, errors, F: w.COBI_FRONT, $: (s, r) => (r || w.document).querySelector(s), $$: (s, r) => Array.from((r || w.document).querySelectorAll(s)), close: () => w.close() };
}
const words = (n) => n ? n.textContent.replace(/\s+/g, " ").trim() : null;
const lines = (n) => Array.from(n.children).map(words).filter(Boolean).join(" | ");
/* what a reader of the page without this script has: every element, attribute and word, the scripts themselves aside */
function whole(p) { const root = p.d.documentElement.cloneNode(true); root.querySelectorAll("script").forEach((s) => s.remove()); return root.outerHTML; }
function firstDifference(a, b) { let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.length === b.length && i === a.length ? "" : "at " + i + ": …" + a.slice(Math.max(0, i - 80), i + 120) + "… | …" + b.slice(Math.max(0, i - 80), i + 120); }

/* the old menu as its own markup stands: each group with what is showing in it, then what stands above the groups */
const SHORT = { "Strategy & Impact": "Strategy", "Reference & Curation": "Reference", "Sierra & Team Tools": "Team tools" };
function oldMenu(p) {
  const showing = (b) => b.style.display !== "none" && !b.hidden && b.getAttribute("data-nav-hidden") !== "1", item = (b) => ({ name: words(b), href: b.getAttribute("data-tab") ? "#" + b.getAttribute("data-tab") : b.getAttribute("href"), target: b.getAttribute("target") || "" });
  const kids = Array.from(p.$("nav.cpl-tabs").children), groups = {}, loose = [];
  kids.forEach((c) => {
    if (c.classList.contains("cpl-nav-group")) { const w = words(p.$(".cpl-nav-group-head span", c)), items = p.$$(".cpl-tab", c).filter(showing).map(item); if (items.length) groups[SHORT[w] || w] = items; }
    else if (c.classList.contains("cpl-tab") && showing(c) && c.getAttribute("data-tab") !== "dashboard") loose.push(item(c));
  });
  return { groups, loose };
}
function newMenu(p) {
  const groups = {};
  p.$('.cfr-menu [data-cfr-open="all"]').click();
  p.$$("#cfr-panel-views .cfr-group").forEach((g) => { groups[words(p.$("h2", g))] = p.$$("li", g).map((li) => { const a = p.$("a", li), more = p.$(".cfr-vh", a); return { name: words(a).replace(more ? words(more) : "", "").trim(), href: a.getAttribute("href"), target: a.getAttribute("target") || "", line: a.getAttribute("title") || "" }; }); });
  p.$('.cfr-menu [data-cfr-open="all"]').click();
  return groups;
}
const bare = (v) => ({ name: v.name, href: v.href, target: v.target });
/* each group of the old menu opens with the same views in the same order, and what stood above the groups follows in some group */
function agree(p) {
  const old = oldMenu(p), now = newMenu(p), bad = [];
  Object.keys(old.groups).forEach((g) => { if (!now[g] || !same(now[g].slice(0, old.groups[g].length).map(bare), old.groups[g])) bad.push(g); });
  const rest = Object.keys(now).flatMap((g) => now[g].slice((old.groups[g] || []).length).map(bare)), key = (a) => a.map((v) => JSON.stringify(v)).sort();
  if (!same(key(rest), key(old.loose))) bad.push("above the groups: " + JSON.stringify(rest).slice(0, 200) + " | " + JSON.stringify(old.loose).slice(0, 200));
  const order = Object.keys(now).filter((g) => old.groups[g]);
  if (!same(order, Object.keys(old.groups))) bad.push("order " + order.join(", "));
  return bad;
}
/* every panel that some view of this site opens down the side of the window, from the scripts that draw them. Two read
   the band's foot themselves, and the Library's bar stands at the side of a phone alone. */
function sidePanels() {
  const OWN_WAY = ["cho-panel", "cst-panel", "lib-side"], found = [];
  fs.readdirSync(".").filter((f) => /\.js$/.test(f) && f !== "cobi_front.js" && fs.statSync(f).size < 3e6).concat("sierra/sidebar.js").forEach((file) => {
    for (const [, selector, body] of read(file).matchAll(/([^{}"'`;\n]{1,120})\{([^{}]{0,900})\}/g)) {
      const has = (k) => new RegExp("(?:^|[;\\s\"'])" + k + ":\\s*0\\b").test(body), name = (/\.([\w-]+)\s*$/.exec(selector.trim()) || [])[1];
      if (name && /position:\s*fixed/.test(body) && has("top") && has("right") && has("bottom") && !has("left") && !OWN_WAY.includes(name)) found.push({ file, name, z: Number((/z-index:\s*(\d+)/.exec(body) || [])[1] || 0) });
    }
  });
  return found;
}
/* the programs CPL Pathways' card turns through, [control number, title, college], and each one's own address in CPL Pathways, as a student has it */
const FEATURED = JSON.parse(/var FEATURED = (\[\[[\s\S]*?\]\]);/.exec(SOURCE)[1]), addressOf = ([control, , college]) => "#cpl-pathways/college/" + encodeURIComponent(college) + "/record/" + control + "/public";
/* a place on the wall: its name, a link, then its line, and only then a picture or a plate */
function namedFirst(f) { const c = f.firstElementChild, pic = f.querySelector(".cfr-pic"); return c.tagName === "FIGCAPTION" && c.children.length === 2 && c.children[0].matches("a.cfr-w[href]") && !!words(c.children[0]) && !!words(c.children[1]) && !c.contains(pic) && !!(c.compareDocumentPosition(pic) & 4); }
const press = (p, key, on) => (on || p.d.activeElement).dispatchEvent(new p.w.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

// ── what turns by itself: this week in the header, and CPL Pathways' card ──
/* Their seconds run on a clock of this test's own (pass), and every other timer on the real one. Less motion, a browser tab out of
   sight and the keyboard are switches too (jsdom never counts a link as reached by the keyboard). asked: the pictures the page has asked for since it opened, each of which comes in 300 ms later by that clock,
   or not at all with w.slow. ran: told the time after each timer. */
function clock(w) {
  const set = w.setTimeout.bind(w), clear = w.clearTimeout.bind(w), held = new Map(), plain = w.matchMedia, told = [], began = Date.now();
  let now = 0, id = 1e6;
  w.setTimeout = (f, ms, ...a) => ms > 5000 && ms < 10000 ? (held.set(++id, { f, at: now + ms }), id) : set(f, ms, ...a);
  w.clearTimeout = (t) => { if (!held.delete(t)) clear(t); };
  w.Date.now = () => began + now;
  w.pass = (ms) => { const end = now + ms; for (let next; (next = [...held].filter((h) => h[1].at <= end).sort((a, b) => a[1].at - b[1].at)[0]);) { now = next[1].at; held.delete(next[0]); next[1].f(); if (w.ran) w.ran(now); } now = end; };
  w.armed = () => [...held.values()].filter((h) => !h.picture).length;
  w.matchMedia = (q) => Object.assign(plain(q), /reduce/.test(q) ? { matches: !!w.calm, addEventListener(n, f) { told.push(f); } } : {});
  w.less = (on) => { w.calm = on; told.forEach((f) => f()); };
  Object.defineProperty(w.document, "hidden", { configurable: true, get: () => !!w.away });
  w.leave = (away) => { w.away = away; w.document.dispatchEvent(new w.Event("visibilitychange")); };
  const find = w.Element.prototype.querySelector;
  w.Element.prototype.querySelector = function (q) { const n = w.document.activeElement; return q !== ":focus-visible" ? find.call(this, q) : w.keyed && n !== this && this.contains(n) ? n : null; };
  w.asked = [];
  Object.defineProperty(w.HTMLImageElement.prototype, "src", { configurable: true, get() { return this.getAttribute("src") || ""; }, set(v) { this.setAttribute("src", v); w.asked.push(v); if (!w.slow) held.set(++id, { picture: true, at: now + 300, f: () => this.dispatchEvent(new w.Event("load")) }); } });
}
/* Both wait for each of these: the turning stops at once, Next works all the same, and the whole time begins again when the wait is over.
   block is what turns, now() the place of what it shows among its many, pace its seconds, says the words of the check. */
async function waits(p, block, now, many, pace, says, more) {
  const turn = (k) => p.$('[data-cfr-turn="' + k + '"]', block), fire = (e) => block.dispatchEvent(new p.w.Event(e)), go = async (hash) => { p.w.location.hash = hash; await wait(90); };
  const tab = (n) => { p.w.keyed = true; n.focus(); }, off = () => { p.w.keyed = false; p.d.activeElement.blur(); }, shut = () => { press(p, "Escape", p.d.body); off(); };
  const WAITS = Object.assign({
    "the pointer is in it": [() => fire("pointerenter"), () => fire("pointerleave")],
    "the keyboard is in it": [() => tab(turn("next")), off, () => { press(p, "Enter"); turn("next").click(); turn("next").dispatchEvent(new p.w.KeyboardEvent("keyup", { key: "Enter", bubbles: true })); }],
    "Pause is on": [() => turn("pause").click(), () => turn("pause").click()],
    "the browser tab is out of sight": [() => p.w.leave(true), () => p.w.leave(false)],
    "a menu is open": [() => p.$('.cfr-menu [data-cfr-open="links"]').click(), shut],
    "less motion is asked for": [() => p.w.less(true), () => p.w.less(false)],
    "another view is open": [() => go("#library"), () => go("#dashboard")]
  }, more && more(tab, off, shut));
  for (const [what, [begin, end, next]] of Object.entries(WAITS)) {
    p.w.pass(3000); await begin();
    /* 25 seconds are three turns, and neither has three or six to a round, so a turn that should not have come never ends where it began */
    const from = now(); p.w.pass(25000); const held = now(); (next || (() => turn("next").click()))(); const pressed = now(); p.w.pass(25000); const after = now(); await end();
    p.w.pass(pace * 1000 - 1); const not = now(); p.w.pass(1);
    check(says(what), held === from && pressed === (from + 1) % many && after === pressed && not === pressed && now() === (pressed + 1) % many, [from, held, pressed, after, not, now()].join(" "));
  }
}

// ── E. this week in the header ──
async function headline() {
  const week = (more) => ({ "kb/status/front_week.json": Object.assign({ as_of: "2026-12-28", since: "2026-12-20", moved: 0, students: [], applied: [], transcribed: [], reached: [] }, more) });
  const says = (p) => p.$$(".cfr-week .cfr-now").map(words).join(" + "), turn = (p, k) => p.$('.cfr-week [data-cfr-turn="' + k + '"]');
  const place = (name) => (1440 * 0.012 + 1440 * 0.976 / 115 * (COLLEGES.indexOf(name) + 0.5)).toFixed(1) + "px";
  /* what is lit now, and every name that stands on the range and is not on its way out */
  const lights = (p) => p.$$(".cfr-lights>.cfr-glow:not(.cfr-goes)").map((n) => n.style.left).sort(), named = (p) => p.$$(".cfr-tags>.cfr-tag:not(.cfr-yields),.cfr-tags>.cfr-name,.cfr-lights>.cfr-tag:not(.cfr-goes)").map(words);
  const twice = (a) => a.filter((n, i) => a.indexOf(n) !== i);

  /* a week without news, and no week file at all: nothing of this is in the header */
  const alone = [row("tab", "front-page", { orgs: ["sierra"] })], none = await open({ before: clock, nav: alone, files: { "kb/status/front_week.json": null } }), quiet = await open({ before: clock, nav: alone, files: week() });
  const bare = (p) => p.$(".header").outerHTML;
  check("E ⭐ without news the header is as it was: no block, no light, no room kept for them", bare(none) === bare(quiet) && !/cfr-week|cfr-light|cfr-glow|This week/.test(bare(quiet)) && quiet.$(".cfr-lead").nextElementSibling === quiet.$(".cfr-how") && !quiet.d.documentElement.hasAttribute("data-cfr-week") && !quiet.w.armed(), firstDifference(bare(none), bare(quiet)));
  /* whose names the range shows by itself: one of them will be in the news, and so will the neighbor of another */
  const short = Object.fromEntries(quiet.F._colleges().map((c) => [c.short, c.name])), own = quiet.$$(".cfr-tags>.cfr-tag").map((n) => short[words(n)]);
  const beside = own.map((n) => [n, COLLEGES[COLLEGES.indexOf(n) + 2]]).filter((x) => x[1] && !own.includes(x[1]) && x[0] !== own[0]).pop(), FAR = COLLEGES[60], [HERE, NEAR] = [own[0], beside[1]];
  none.close(); quiet.close();

  const p = await open({ before: clock, files: week({ moved: 4, students: [[HERE, 118], [NEAR, 27]], applied: [[HERE, 1294]], reached: [[FAR, 12]] }) }), block = p.$(".cfr-week"), all = p.$$(".cfr-lines p").map(words), now = () => all.indexOf(says(p));
  check("E ⭐ it stands between the figures and the words by the range, one sentence showing, with three words under it", p.$(".cfr-lead").nextElementSibling === block && block.nextElementSibling === p.$(".cfr-how") && all.length === 4 && now() === 0 && same(p.$$(".cfr-week .cfr-turns button").map(words), ["Next", "Pause", "See all"]) && block.getAttribute("aria-labelledby") === "cfr-week" && words(p.$("#cfr-week")) === "This week in the colleges", all.join(" | "));

  // the colleges it names, lit
  const first = lights(p), stays = p.$(".cfr-lights>.cfr-glow"), tag = (n) => p.$$(".cfr-tags>.cfr-tag").find((t) => short[words(t)] === n);
  check("E ⭐ the two colleges of a sentence are lit where they stand, and no other", same(first, [place(HERE), place(NEAR)].sort()), first + " for " + [place(HERE), place(NEAR)]);
  check("E ⭐ a name that stands on the range already is not written again; the other is written once", own.includes(HERE) && !twice(named(p)).length && named(p).includes(words(tag(HERE))) && same(p.$$(".cfr-lights>.cfr-tag").map((n) => short[words(n)]), [NEAR]), twice(named(p)).join(", "));
  check("E ⭐ a name in the way of a lit one steps back, and no name that is lit does", tag(beside[0]).classList.contains("cfr-yields") && !tag(HERE).classList.contains("cfr-yields") && p.$$(".cfr-yields").length < own.length - 1, p.$$(".cfr-yields").map(words).join(", "));
  turn(p, "next").click();
  check("E ⭐ a college the next sentence names too stays lit, and the other goes", same(lights(p), [place(HERE)]) && p.$$(".cfr-lights>.cfr-glow").includes(stays) && !tag(beside[0]).classList.contains("cfr-yields"), lights(p).join(", "));
  turn(p, "next").click(); const third = lights(p); turn(p, "next").click();
  check("E ⭐ a sentence that names no college lights none", same(third, [place(FAR)]) && now() === 3 && !lights(p).length && !p.$(".cfr-yields"), third + " | " + lights(p));
  await wait(450);
  check("E what was lit is gone once it has faded", !p.$(".cfr-lights").children.length);

  // the pace
  p.w.pass(6999); const early = now(); p.w.pass(1); const onTime = now(); p.w.pass(6999); const still = now(); p.w.pass(1);
  check("E ⭐ a sentence stands seven seconds and not less, and after the last the first comes again", early === 3 && onTime === 0 && still === 0 && now() === 1, [early, onTime, still, now()].join(" "));

  // what it waits for
  await waits(p, block, now, 4, 7, (what) => "E ⭐ while " + what + " it waits, Next works, and seven seconds later it goes on", (tab, off, shut) => ({ "See all is open": [() => p.$('.cfr-week [data-cfr-open="week"]').click(), shut] }));
  turn(p, "next").focus(); const from = now(); p.w.pass(7000); turn(p, "next").blur();
  check("E a word pressed with the mouse keeps the keyboard, and holds nothing once the pointer has left", now() === (from + 1) % 4, from + " " + now());
  turn(p, "pause").click(); const play = words(turn(p, "pause")); turn(p, "pause").click();
  p.w.less(true); const gone = turn(p, "pause").hidden; p.w.less(false);
  check("E Pause reads Play while it is on, keeps its width, and is not offered where nothing turns by itself", play === "Play" && words(turn(p, "pause")) === "Pause" && turn(p, "pause").dataset.word === "Pause" && gone && !turn(p, "pause").hidden);
  check("E ⭐ after another view Today's range is lit again", same(lights(p), lit(p)), lights(p).join(", "));
  function lit(q) { return q.$$(".cfr-week .cfr-now [data-cfr-college]").map((b) => place(b.getAttribute("data-cfr-college"))).sort(); }

  // who hears it
  const live = () => p.$(".cfr-lines").getAttribute("aria-live"); p.w.pass(7000); const quietly = live(); turn(p, "next").click(); const aloud = live(); p.w.pass(7000);
  check("E ⭐ a sentence that comes by itself interrupts nobody; the one after Next is announced, politely", quietly === "off" && aloud === "polite" && live() === "off" && !p.$$(".cfr-week [role=alert],.cfr-week [role=status]").length, [quietly, aloud, live()].join(" "));

  // See all
  const word = p.$('.cfr-week [data-cfr-open="week"]'), sheet = p.$("#cfr-panel-week"); word.focus(); word.click();
  const listed = p.$$("li", sheet).map(words), at = p.d.activeElement;
  check("E ⭐ See all opens every line of the week in the page's own panel, its colleges still to be pressed", !sheet.hidden && same(listed, all) && same(p.$$("li [data-cfr-college]", sheet).map(words), p.$$(".cfr-lines [data-cfr-college]").map(words)) && word.getAttribute("aria-expanded") === "true" && word.getAttribute("aria-controls") === sheet.id && at === p.$("h2", sheet) && !!p.$("[data-cfr-close]", sheet), listed.join(" | "));
  press(p, "Escape", p.d.body);
  check("E Escape closes it and gives the keyboard back to the word", sheet.hidden && p.d.activeElement === word && word.getAttribute("aria-expanded") === "false"); word.blur();

  // every look: each sentence, its colleges lit and no other, no name twice
  const bad = [], looked = [];
  for (const [look, press] of [["the mountains", null], ["College names", "names"], ["both", "bars"], ["Bars", "names"], ["the mountains again", "mountains"]]) {
    if (press) { p.$('[data-cfr-how="' + press + '"]').click(); await wait(1100); }
    for (let i = 0; i < 4; i++) {
      const mine = p.$$(".cfr-week .cfr-now [data-cfr-college]").map((b) => b.getAttribute("data-cfr-college")), on = p.$$(".cfr-name.cfr-lit").map((n) => short[words(n)]), names = named(p).map((n) => short[n]);
      if (twice(named(p)).length) bad.push(look + " " + i + " twice: " + twice(named(p)));
      if (p.$$(".cfr-lights>.cfr-glow:not(.cfr-goes)").length !== mine.length || !mine.every((n) => names.includes(n))) bad.push(look + " " + i + " not lit: " + mine);
      if (p.$(".cfr-name") ? !same(on.slice().sort(), mine.slice().sort()) || p.$(".cfr-lights>.cfr-tag:not(.cfr-goes)") : on.length) bad.push(look + " " + i + " brightened: " + on);
      looked.push(mine.length); turn(p, "next").click();
    }
  }
  check("E ⭐ on the mountains and on the bars, names shown or not, each sentence lights its own colleges and writes none twice", !bad.length && looked.join("").split("").sort().join("") === "00000111111111122222".slice(0, looked.length), bad.join(" | ") + " " + looked.join(""));
  check("E nothing broke", !p.errors.length && !p.F.failed, p.errors.join(" | ")); p.close();

  const one = await open({ before: clock, nav: alone, files: week({ moved: 1 }) });
  check("E ⭐ a week with one line has no Next, no Pause and no See all, and nothing turns", words(one.$(".cfr-week")) === "This week in the colleges1 college moved forward since December 20." && !one.$(".cfr-week button,.cfr-turns,#cfr-panel-week") && !one.w.armed() && one.d.documentElement.getAttribute("data-cfr-week") === "1", words(one.$(".cfr-week")));
  one.close();

  /* three neighbors in one sentence, the one in the middle with a name on the range already: a thread over the wrong mountain would name
     the wrong college */
  const mid = COLLEGES.indexOf(own.find((n) => COLLEGES.indexOf(n) > 20 && COLLEGES.indexOf(n) < 90)), three = [mid, mid - 1, mid + 1].map((i) => COLLEGES[i]);
  const near = await open({ before: clock, files: week({ students: three.map((n, i) => [n, 90 - i]), moved: 3 }) }), over = {};
  near.$$(".cfr-lights>.cfr-tag").forEach((n) => { over[short[words(n)]] = (parseFloat(n.style.left) + parseFloat(n.style.getPropertyValue("--cfr-aside"))).toFixed(1) + "px"; });
  const unhung = three.filter((n) => !over[n]), put = near.$$(".cfr-tags>.cfr-tag:not(.cfr-yields),.cfr-lights>.cfr-tag").map((n) => ({ says: words(n), x: parseFloat(n.style.left), y: parseFloat(n.style.top), w: words(n).length * 4 }));
  const on = put.flatMap((a, i) => put.slice(i + 1).filter((b) => Math.abs(a.x - b.x) < a.w + b.w && Math.abs(a.y - b.y) < 24).map((b) => a.says + " on " + b.says));
  check("E ⭐ neighbors named together each have a name, once, on a thread over their own mountain, and none runs into another", lights(near).length === 3 && three.every((n) => named(near).filter((s) => short[s] === n).length === 1) && Object.keys(over).every((n) => over[n] === place(n)) && unhung.length < 2 && unhung.every((n) => n === three[0]) && !on.length, JSON.stringify([three, over, unhung, on]));
  near.close();

  /* on a narrow window the band is taller for it: the room is there before the file is, and goes only when there is no news. The range is
     drawn once, when the week is known, and does not wait longer than a second and a half for a file that never comes */
  const later = (week) => { const gate = {}; gate.before = (w) => { const real = w.fetch, held = new Promise((ok) => { gate.go = ok; }); w.fetch = (u) => /front_week\.json/.test(String(u)) ? held.then(() => week ? { ok: true, status: 200, json: () => Promise.resolve(week) } : { ok: false, status: 404 }) : real(u); }; return gate; };
  const NEWS = week({ moved: 2, students: [[FAR, 30]] })["kb/status/front_week.json"], attr = (p) => p.d.documentElement.getAttribute("data-cfr-week"), kept = [], drawn = [];
  for (const news of [NEWS, null]) { const gate = later(news), q = await open(gate); kept.push(attr(q)); drawn.push(!!q.$(".cfr-ridge")); gate.go(); await wait(60); kept.push(attr(q)); drawn.push(!!q.$(".cfr-ridge")); q.close(); }
  check("E ⭐ its room is kept before its file is in, and given back in a week without it; the range waits for it and is drawn once", same(kept, ["", "2", "", null]) && same(drawn, [false, true, false, true]), JSON.stringify([kept, drawn]));
  const never = await open(later(NEWS)); await wait(1500);
  check("E a file that never comes holds the range a second and a half, and no longer", !!never.$(".cfr-ridge") && !never.errors.length && !never.F.failed, never.errors.join(" | "));
  never.close();
  const inside = await open({ at: "#library", files: { "kb/status/front_week.json": NEWS } });
  check("E a visit that opens on a view does not ask for the week until Today does", attr(inside) === null && !inside.$(".cfr-week") && !!inside.$(".cfr-ridge"), attr(inside));
  inside.close();
}

// ── I. CPL Pathways' card: one featured program at a time ──
async function card() {
  const NO_WEEK = { "kb/status/front_week.json": null }, CONTROLS = FEATURED.map((f) => f[0]), file = (n) => (/^cobi_front\/wall_cpl-pathways_(\w+)\.webp$/.exec(typeof n === "string" ? n : n.getAttribute("src")) || [])[1];
  const cardOf = (p) => {
    const box = p.$(".cfr-hang .cfr-large"), pics = () => p.$$(".cfr-pic img", box);
    return { box, pics, turn: (k) => p.$('[data-cfr-turn="' + k + '"]', box), live: () => p.$(".cfr-egs", box).getAttribute("aria-live"), asked: () => p.w.asked.map(file),
      /* the place of the program shown: one picture and one link, both of the same program. Anything else reads as what is wrong */
      now() { const a = pics().filter((n) => n.matches(".cfr-now")).map(file), b = p.$$(".cfr-egs .cfr-now", box), i = CONTROLS.indexOf(a[0]); return a.length === 1 && b.length === 1 && i >= 0 && b[0].getAttribute("href") === addressOf(FEATURED[i]) && words(b[0]) === FEATURED[i][1] + ", " + FEATURED[i][2] ? i : JSON.stringify([a, b.map(words)]); } };
  };

  // what it shows, and where its words lead
  const p = await open({ before: clock, files: NO_WEEK }), c = cardOf(p), name = p.$("figcaption a", c.box), links = p.$$(".cfr-egs a", c.box), under = p.$(".cfr-feat", c.box);
  check("I ⭐ CPL Pathways' card opens on Fire Technology and says it is a featured example; Next, Pause and All pathways stand with it under the picture", c.now() === 0 && FEATURED[0][1] === "Fire Technology" && words(p.$(".cfr-eg", under)).startsWith("Featured example: Fire Technology, San Diego Miramar College") && same(p.$$(".cfr-turns>*", under).map(words), ["Next", "Pause", "All pathways"]) && !!(p.$(".cfr-pic", c.box).compareDocumentPosition(under) & 4), c.now() + " " + words(under));
  const leads = async (n) => { n.click(); await wait(90); const at = p.w.location.hash + " " + p.w.CPL_TABS.current(); p.w.location.hash = "#dashboard"; await wait(90); return at; }, front = [await leads(name), await leads(p.$(".cfr-turns a", under))];
  check("I ⭐ its name, which the picture is part of, and All pathways open the front page of CPL Pathways", words(name) === "CPL Pathways" && same(front, ["#cpl-pathways cpl-pathways", "#cpl-pathways cpl-pathways"]) && /\.cfr-hang figcaption \.cfr-w::after\{content:'';position:absolute;inset:0;/.test(p.$("#cobi-front-css").textContent), front.join(" | "));
  const own = await leads(links[0]);
  check("I ⭐ the words under the picture open the program it shows, at that program's own address", same(links.map((n) => n.getAttribute("href")), FEATURED.map(addressOf)) && own === addressOf(FEATURED[0]) + " cpl-pathways", own);

  // its pace, and one picture ahead
  const first = c.asked(), order = [], ahead = []; p.w.pass(7999); const early = c.now(); p.w.pass(1);
  for (let i = 0; i < 7; i++) { order.push(c.now()); ahead.push(p.w.asked.length); p.w.pass(8000); }
  check("I ⭐ each program stands eight seconds and not less, its picture and its words together, and after the last the first comes again", early === 0 && same(order, [1, 2, 3, 4, 5, 0, 1]), early + " | " + order.join(" "));
  check("I ⭐ the page brings the first picture alone; each of the others is asked for while the one before it stands, and once", same(first, [CONTROLS[1]]) && same(ahead, [2, 3, 4, 5, 5, 5, 5]) && same(c.asked(), CONTROLS.slice(1)) && c.pics().length === FEATURED.length && c.pics().every((n) => n.getAttribute("alt") === ""), first + " | " + ahead + " | " + c.asked());

  // what it waits for: all that the week does, and the keyboard on any word of it
  await waits(p, c.box, c.now, FEATURED.length, 8, (what) => "I ⭐ CPL Pathways' card: while " + what + " it waits, Next works, and eight seconds later it goes on", (tab, off) => ({
    "the keyboard is on the program it names": [() => tab(p.$(".cfr-egs .cfr-now", c.box)), off],
    "the keyboard is on All pathways": [() => tab(p.$(".cfr-turns a", under)), off],
    "the keyboard is on its name": [() => tab(name), off]
  }));
  c.turn("pause").click(); const play = words(c.turn("pause")); c.turn("pause").click();
  check("I its Pause reads Play while it is on", play === "Play" && words(c.turn("pause")) === "Pause" && c.turn("pause").dataset.word === "Pause", play);
  p.w.pass(8000); const quietly = c.live(); c.turn("next").click(); const aloud = c.live(); p.w.pass(8000);
  check("I ⭐ a program that comes by itself interrupts nobody; the one after Next is announced, politely", quietly === "off" && aloud === "polite" && c.live() === "off", [quietly, aloud, c.live()].join(" "));
  check("I the card turns with no error", !p.errors.length && !p.F.failed, p.errors.join(" | ")); p.close();

  const calm = await open({ before(w) { clock(w); w.calm = true; }, files: NO_WEEK }), s = cardOf(calm); calm.w.pass(60000); const stood = s.now(), timed = calm.w.armed(); s.turn("next").click();
  check("I ⭐ for a reader who asked for less motion it rests from the start, without Pause, and Next turns it", stood === 0 && !timed && s.turn("pause").hidden && s.now() === 1, [stood, timed, s.now()].join(" ")); calm.close();

  // a picture that is late, and one that never comes
  const slow = await open({ before(w) { clock(w); w.slow = true; }, files: NO_WEEK }), l = cardOf(slow), land = (n, how) => l.pics().filter((x) => file(x) === CONTROLS[n]).forEach((x) => x.dispatchEvent(new slow.w.Event(how || "load")));
  slow.w.pass(20000); const late = [l.now()]; l.turn("next").click(); late.push(l.now()); slow.w.pass(20000); late.push(l.now()); land(1); late.push(l.now(), l.live());
  check("I ⭐ a picture that is not in yet is never shown: the program before it stays, and after Next the new one comes the moment it lands", same(late, [0, 0, 0, 1, "polite"]), late.join(" "));
  land(2, "error"); const instead = l.asked().slice(-1)[0], round = []; land(3);
  for (const n of [4, 5, 0, 0, 0, 0]) { slow.w.pass(8000); round.push(l.now()); if (n) land(n); }
  check("I ⭐ a program whose picture cannot be had is passed over, and the one after it is asked for", instead === CONTROLS[3] && same(round, [3, 4, 5, 0, 1, 3]) && same(l.asked(), CONTROLS.slice(1)) && !slow.errors.length, instead + " | " + round.join(" ")); slow.close();

  // out of sight: a browser says when a quarter of the picture is in the window
  const far = await open({ before(w) { clock(w); w.IntersectionObserver = function (f) { this.observe = (n) => { if (n.closest(".cfr-hang")) w.sight = (on) => f([{ isIntersecting: on }]); }; this.unobserve = this.disconnect = () => {}; }; }, files: NO_WEEK }), v = cardOf(far), state = () => [v.now(), far.w.asked.length, far.w.armed()], seen = [];
  far.w.pass(30000); seen.push(state()); far.w.sight(true); seen.push(state()); far.w.pass(8000); seen.push(state()); far.w.sight(false); far.w.pass(30000); seen.push(state()); far.w.sight(true); far.w.pass(8000); seen.push(state());
  check("I ⭐ out of sight it stands still and asks for no picture; in sight it asks for the next one and goes on", same(seen, [[0, 0, 0], [0, 1, 1], [1, 2, 1], [1, 2, 0], [2, 3, 1]]), JSON.stringify(seen)); far.close();

  // beside this week in the colleges
  const both = await open({ before: clock }), b = cardOf(both), block = both.$(".cfr-week"), says = () => both.$$(".cfr-week .cfr-now").map(words).join(), time = () => both.w.Date.now(), turned = { week: [], card: [] }; let was = [says(), b.now()];
  const look = () => { const is = [says(), b.now()]; if (is[0] !== was[0]) turned.week.push(time()); if (is[1] !== was[1]) turned.card.push(time()); was = is; }, apart = (a, c) => Math.min(...a.flatMap((x) => c.map((y) => Math.abs(x - y)))), gaps = (a) => a.slice(1).map((x, i) => x - a[i]);
  both.w.ran = look; both.w.pass(600000); const calmly = { near: apart(turned.week, turned.card.slice(1)), first: apart(turned.week, turned.card), week: gaps(turned.week), card: gaps(turned.card) };
  check("I ⭐ beside this week in the colleges, in ten minutes: the week keeps its seven seconds to the dot, the card six to ten, and the two turn two seconds apart or more, the card's first turn one", calmly.near >= 2000 && calmly.first >= 1000 && calmly.week.length > 80 && calmly.week.every((x) => x === 7000) && calmly.card.length > 65 && calmly.card.every((x) => x >= 6000 && x <= 10000), JSON.stringify(calmly).slice(0, 600));
  /* the week is turned by hand, and rested on, at sixty odd moments */
  const pressed = [], over = (e) => block.dispatchEvent(new both.w.Event(e)), began = time(); turned.week = []; turned.card = [];
  for (let i = 0; i < 60; i++) { both.w.pass(900 + i * 1370 % 7100); if (i % 3) { both.$('[data-cfr-turn="next"]', block).click(); pressed.push(time()); was = [says(), b.now()]; } else { over("pointerenter"); both.w.pass(600 + i * 530 % 4100); over("pointerleave"); } }
  const after = Math.min(...turned.card.flatMap((x) => pressed.filter((y) => y <= x).map((y) => x - y))), upset = { near: apart(turned.week, turned.card), after, turns: turned.card.length, seconds: Math.round((time() - began) / 1000) };
  check("I ⭐ nor within a second when the week is turned by hand or waits, and the card still goes on", upset.near >= 1000 && upset.after >= 1000 && turned.week.length > 5 && upset.turns > upset.seconds / 16, JSON.stringify(upset));
  const count = (ms) => { turned.week = []; turned.card = []; both.w.pass(ms); return [turned.week.length > 5, turned.card.length > 5]; }; b.turn("pause").click(); const cardHeld = count(60000); b.turn("pause").click(); both.$('[data-cfr-turn="pause"]', block).click(); const weekHeld = count(60000);
  check("I ⭐ Pause on the card stops the card alone, and Pause on the week the week alone", same(cardHeld, [true, false]) && same(weekHeld, [false, true]), cardHeld + " | " + weekHeld);
  check("I the two turn with no error", !both.errors.length && !both.F.failed, both.errors.join(" | ")); both.close();

  let answer = null;
  const left = await open({ before(w) { clock(w); const real = w.fetch; w.fetch = (u) => /\/cobi_nav\?/.test(String(u)) ? new Promise((ok) => { answer = (list) => ok({ ok: true, status: 200, json: () => Promise.resolve(list) }); }) : real(u); }, files: NO_WEEK }), timedAt = [!!left.$(".cfr-feat"), left.w.armed()];
  answer([row("tab", "front-page", { orgs: ["sierra"] })]); await wait(30); timedAt.push(!!left.$(".cfr-feat"), left.w.armed());
  check("I ⭐ a card that a saved choice takes off the wall stops at once", same(timedAt, [true, 1, false, 0]), timedAt.join(" ")); left.close();

  // each address in CPL Pathways itself, with a small record where the live table would answer, and where its own featured cards lead. These
  // pages stay open until the run ends: one that is closed while it still reads stops the run
  const V = require("./cpl_pathways_views_page.js"), DRIVE = require("./cpl_pathways_drive.js"), families = JSON.parse(read("kb/reference/cpl_pathways_families.json"));
  const list = (x) => { FEATURED.forEach(([control, title, college]) => { if (!x.colleges.includes(college)) x.colleges.push(college); const at = x.colleges.indexOf(college); x.rows = x.rows.filter((r) => r[0] !== at || r[1] !== control).concat([[at, control, title, 1, 0, 1, 0, 0, 1]]); }); x.n = x.rows.length; delete x.bars; return x; };
  const records = Object.fromEntries(FEATURED.map(([control, title, college]) => [college + "|" + control, V.record(college, control, title, "A.S. Degree", [V.all("Required", [V.course("AAA 1", 3)])], { "AAA 1": { title: "A course", here: V.earns("A credential", "X 1") } })]));
  const visit = async (opts, act) => { const q = await V.open(Object.assign({ list, records }, opts)), root = q.w.document.getElementById("cpl-pathways-root"), soon = async (f) => { for (let i = 0; i < 80 && !f(); i++) await V.tick(25); return f(); }; if (act) await act(root, soon); const title = await soon(() => root.querySelector(".cplpy-main") && DRIVE.pageParts(root).title), side = root.querySelector('.cplpf-as button[aria-pressed="true"]'); return [title, side && side.textContent, q.w.location.hash].join(" | "); };
  const shows = (f) => [f[1], "Student", addressOf(f)].join(" | "), there = [], theirs = [];
  for (const f of FEATURED) there.push(await visit({ hash: addressOf(f) }));
  check("I ⭐ in CPL Pathways each example's address opens that program, on the student's side", same(there, FEATURED.map(shows)), there.join("; "));
  const mine = families.families.filter((m) => CONTROLS.includes(m.open.control));
  for (const m of mine) theirs.push(await visit({ families }, async (root, soon) => { const at = () => Array.from(root.querySelectorAll(".cplpf-ways>li")).find((n) => n.textContent.includes(m.title) && n.textContent.includes(m.college)); (await soon(at)).querySelector("button").click(); }));
  check("I ⭐ and it is the address that CPL Pathways' own featured card for that program leads to", mine.length > 2 && same(theirs, mine.map((m) => shows(FEATURED[CONTROLS.indexOf(m.open.control)]))), theirs.join("; "));
}

// ── I. how the range is shown: every name, and bars by district ──
async function looks() {
  const calm = (w) => { const plain = w.matchMedia; w.matchMedia = (q) => Object.assign(plain(q), { matches: /reduce/.test(q) }); Object.defineProperty(w.Element.prototype, "clientWidth", { get() { return w.wide || 1440; } }); };
  const how = (q, k) => q.$('[data-cfr-how="' + k + '"]'), lookOf = (q) => q.d.documentElement.getAttribute("data-cfr-look"), pressedNow = (q) => ["names", "mountains", "bars"].map((k) => how(q, k).getAttribute("aria-pressed")).join(" ");
  const markup = (q) => q.$(".cfr-range").outerHTML.replace(/ aria-value(?:now|text)="[^"]*"/g, "");
  const nums = (s) => (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const hung = (q) => q.$$(".cfr-name").map((n) => { const at = nums(n.style.transform); return { says: n.textContent, x: at[0], y: at[2], stands: at[3] === 100 }; }).sort((a, b) => a.x - b.x);
  const shapes = (q, k) => q.$$(".cfr-ridge-" + k + '>path[fill^="url(#cfr-m"]').map((n) => { const v = nums(n.getAttribute("d")), x = v.filter((_, i) => i % 2 === 0), y = v.filter((_, i) => i % 2); return { n, v, x: (Math.min(...x) + Math.max(...x)) / 2, q: x.map((a, i) => [a, y[i]]) }; });
  /* a bar is written M x foot V top H x V foot: its middle, its foot and its height */
  const barsOf = (q, k) => q.$$(".cfr-ridge-" + k + '>path[fill^="url(#cfr-m"]').map((n) => { const m = /^M([\d.-]+) ([\d.]+)V([\d.]+)H([\d.]+)V([\d.]+)Z$/.exec(n.getAttribute("d")) || []; return { x: (+m[1] + +m[4]) / 2, w: m[4] - m[1], foot: +m[2], h: m[2] - m[3], shut: m[2] === m[5] }; }).sort((a, b) => a.x - b.x);
  /* a path as its corners: M and L carry both places, H and V one of them */
  const corners = (d) => { const p = []; (d.match(/[MLHV][^MLHVZ]*/g) || []).forEach((c) => { const v = nums(c), last = p[p.length - 1]; p.push(c[0] === "H" ? [v[0], last[1]] : c[0] === "V" ? [last[0], v[0]] : v); }); return p; };
  const rockAt = (list, x) => Math.min(...list.map((s) => Math.min(...s.q.map((b, i) => { const a = s.q[i - 1]; return a && x >= a[0] && x <= b[0] && b[0] > a[0] ? a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) : Infinity; }))));
  const point = (q, type, x, kind, y) => { const e = new q.w.MouseEvent(type, { bubbles: true, clientX: x, clientY: y || 500 }); Object.defineProperty(e, "pointerType", { value: kind || "mouse" }); q.$(".cfr-range").dispatchEvent(e); };
  const resize = (q, wide) => { q.w.wide = wide; q.w.dispatchEvent(new q.w.Event("resize")); };
  const LIST = JSON.parse(read("kb/reference/funding_college_map.json")), district = Object.fromEntries(LIST.rows.map((r) => [r.map_college, r.district]));
  const BY_DISTRICT = COLLEGES.slice().sort((a, b) => district[a].localeCompare(district[b], "en") || a.localeCompare(b, "en")), VALUE = Object.fromEntries(ROWS.map((r) => [r.college, r]));
  const s = await open({ before: calm, files: { "kb/reference/funding_college_map.json": LIST } }), R = s.$(".cfr-range"), asDrawn = markup(s), kept = () => JSON.stringify([Object.keys(s.w.localStorage).sort(), Object.keys(s.w.sessionStorage).sort()]), keptAtFirst = kept();
  const short = Object.fromEntries(s.F._colleges().map((c) => [c.short, c.name]));
  check("I three words by the range say how it is shown, with the state of each", same(s.$$(".cfr-how button").map(words), ["College names", "Mountains", "Bars"]) && pressedNow(s) === "false true false" && !s.$(".cfr-how").hidden && s.$('.cfr-how [role="group"]').getAttribute("aria-label") === "Show colleges as" && s.$(".cfr-how").nextElementSibling === R && s.$(".cfr-how").previousElementSibling === s.$(".cfr-week") && s.$(".cfr-week").previousElementSibling === s.$(".cfr-lead"), pressedNow(s));

  how(s, "names").click();
  let up = hung(s), rocks = ["s", "a", "t"].flatMap((k) => shapes(s, k));
  /* the names' rule, and the one that takes over in a narrower window: how large the letters are, and how much room a name takes across */
  const styles = s.$("#cobi-front-css").textContent, narrow = [], usual = styles.replace(/@media\(max-width:(\d+)px\)\{((?:[^{}]*\{[^{}]*\})*)\}/g, (_, w, css) => { narrow.push([+w, css]); return ""; });
  const lettersAt = (wide) => [usual].concat(narrow.filter((m) => wide <= m[0]).map((m) => m[1])).reduce((got, css) => { const m = /\.cfr-name\{[^}]*?font-size:([\d.]+)px;line-height:([\d.]+)/.exec(css); return m ? { size: +m[1], across: m[1] * m[2] } : got; }, null);
  const crowded = () => up.filter((n, i) => i && n.x - up[i - 1].x < lettersAt(s.w.wide || 1440).across - 0.06).map((n) => n.says);
  check("I ⭐ College names shows every college once, in place of the ten larger names", up.length === 115 && same(up.map((n) => short[n.says]), COLLEGES) && !s.$$(".cfr-tag").length && pressedNow(s) === "true true false" && lookOf(s) === "names", up.length + " " + s.$$(".cfr-tag").length);
  const sizes = [1920, 1440, 390].map((w) => lettersAt(w).size);
  check("I ⭐ the names are as small as the platforms allow: ten pixels, and eleven on a phone", same(sizes, [10, 10, 11]) && s.w.getComputedStyle(s.$(".cfr-name")).fontSize === "10px" && !/font-size|--cfr-name/.test(markup(s)) && !/data-cfr-look[^{},]*\.cfr-name\{[^}]*font/.test(styles), sizes.join(" "));
  check("I ⭐ no name runs into its neighbor's column", !crowded().length, crowded().slice(0, 4).join(", "));
  const buried = up.filter((n) => !n.stands || [-5, 0, 5].some((d) => n.y > rockAt(rocks, n.x + d) - 1)).map((n) => n.says), adrift = up.filter((n) => Math.min(...[-6, -4, -2, 0, 2, 4, 6].map((d) => rockAt(rocks, n.x + d))) - n.y > 6).map((n) => n.says);
  check("I ⭐ a name stands just above the rock under it, never on it", !buried.length && !adrift.length, "on the rock: " + buried.slice(0, 4) + "; adrift: " + adrift.slice(0, 4));

  /* the outline and the details, in both looks */
  const tellsOf = (n) => { const x = up.find((u) => short[u.says] === n).x; point(s, "pointermove", x + 2); return { name: words(s.$(".cfr-tip b")), last: words(s.$(".cfr-tip small")), all: words(s.$(".cfr-tip")), off: s.$(".cfr-tip").hidden, x, middle: s.$(".cfr-pick").getAttribute("d").split("M").slice(1).map((d) => { const v = corners("M" + d).map((c) => c[0]); return (Math.min(...v) + Math.max(...v)) / 2; }), slider: R.getAttribute("aria-valuetext") }; };
  const follows = (n, last, parts) => { const t = tellsOf(n); return t.name === n && !t.off && last.test(t.last) && t.slider.startsWith(n) && t.middle.length === parts && t.middle.every((m) => Math.abs(m - t.x) < 1.5) ? "" : n + " " + JSON.stringify([t.name, t.last, t.x, t.middle]); };
  let lost = [BIG, BARE, COLLEGES[60], COLLEGES[114]].map((n) => follows(n, /^Skyline of .+ feet, seen from the /, 3)).filter(Boolean);
  check("I ⭐ on the mountains the outline and the details follow the college under the pointer", !lost.length, lost.join(" | "));

  how(s, "bars").click();
  up = hung(s);
  check("I ⭐ Bars stand by district, then by college, each A to Z", same(up.map((n) => short[n.says]), BY_DISTRICT) && COLLEGES.every((n) => district[n]) && pressedNow(s) === "true false true" && lookOf(s) === "bars names", up.map((n, i) => (short[n.says] === BY_DISTRICT[i] ? "" : n.says)).filter(Boolean).slice(0, 5).join(", "));
  const beside = (a, b) => Math.abs(BY_DISTRICT.indexOf(a) - BY_DISTRICT.indexOf(b)) === 1 && Math.abs(up.findIndex((n) => short[n.says] === a) - up.findIndex((n) => short[n.says] === b)) === 1;
  check("I a district's colleges stand together, under the district's full name", beside("Irvine Valley College", "Saddleback College") && beside("Columbia College", "Modesto Junior College") && s.F._colleges().find((c) => c.name === "Irvine Valley College").district === "South Orange County Community College District");
  /* the three bars of every college, front to back, and what each stands for */
  const threes = () => { const r = ["s", "a", "t"].map((k) => barsOf(s, k)); return BY_DISTRICT.map((n, i) => r.map((row) => row[i])); };
  const few = (n) => [NONE, TWO, SEVEN].includes(n), FIELD = ["students", "eligible_units", "transcribed_units"], valueOf = (n, r) => few(n) ? (!r && n !== NONE ? 5 : 0) : VALUE[n][FIELD[r]];
  const cols = threes(), line = s.$$(".cfr-zero"), zero = line.length ? Number(line[0].getAttribute("y")) : NaN, ahead = s.$$(".cfr-rise>g").map((g) => g.getAttribute("class").slice(-1)).join("");
  check("I ⭐ one row: every bar of every college stands on the one zero line", line.length === 1 && !s.$(".cfr-ridge>rect") && cols.length === 115 && cols.every((c) => c.length === 3 && c.every((b) => b && b.shut && b.foot === zero)), line.length + " " + JSON.stringify(cols[0]));
  const loose = BY_DISTRICT.filter((n, i) => { const [f, m, back] = cols[i]; return !(Math.abs(f.x - back.x) < 0.002 && Math.abs(m.x - back.x) < 0.002 && Math.abs(back.x - up[i].x) < 0.11 && f.w > 0 && f.w < m.w && m.w < back.w); });
  check("I ⭐ in each column the three share their middle, widest at the back and narrowest in front", !loose.length && ahead === "tas", ahead + " " + loose.slice(0, 3).join(", "));
  const tops = cols.map((c) => c.map((b) => b.h)), tallest = [0, 1, 2].map((r) => Math.max(...tops.map((h) => h[r]))), most = [Math.max(...COLLEGES.map((n) => valueOf(n, 0))), Math.max(...COLLEGES.map((n) => Math.max(valueOf(n, 1), valueOf(n, 2))))], wrong = [];
  BY_DISTRICT.forEach((n, i) => [0, 1, 2].forEach((r) => { const v = valueOf(n, r), want = v / most[r ? 1 : 0] * tallest[0], h = tops[i][r]; if (v ? h < 1 || Math.abs(h - Math.max(1, want)) > 0.51 : h) wrong.push(n + " " + FIELD[r] + " " + h + " want " + want.toFixed(1)); }));
  check("I ⭐ every bar rises on an even scale, at least a pixel where there is anything", !wrong.length && tallest[0] > 100, wrong.length + ": " + wrong.slice(0, 3).join(" | "));
  const uneven = BY_DISTRICT.filter((n, i) => { const A = valueOf(n, 1), T = valueOf(n, 2), [, a, t] = tops[i]; return A && T && t > 1 && Math.abs(t - a * T / A) > 0.51 * (1 + T / A); });
  check("I ⭐ units applied and transcribed share one scale, so the two stand in the ratio of their figures, and students reach the same top on theirs", !uneven.length && tallest[0] === Math.max(tallest[1], tallest[2]), uneven.slice(0, 3).join(", ") + " " + tallest);
  const box = nums(s.$(".cfr-range svg").getAttribute("viewBox")), out = BY_DISTRICT.filter((n, i) => cols[i].some((b) => b.x - b.w / 2 < 0 || b.x + b.w / 2 > box[2] || b.foot > box[3] || b.foot - b.h < 0) || i && cols[i - 1][2].x + cols[i - 1][2].w / 2 >= cols[i][2].x - cols[i][2].w / 2);
  check("I ⭐ no bar leaves the range, and no column touches the next", !out.length && box[2] === 1440, out.slice(0, 3).join(", "));
  check("I the rows' own names are gone", !s.$(".cfr-measure,.cfr-face") && !/cfr-measure|cfr-face/.test(styles + SOURCE));
  check("I with names on, each hangs under its column", up.every((n) => !n.stands && n.y > zero && n.y < zero + 12) && !crowded().length, JSON.stringify(up[0]));
  /* green and brown are about as light as each other, so a dark line one dot wide stands between them */
  const hair = s.$(".cfr-ridge-s>.cfr-gap"), parted = (hair ? hair.getAttribute("d") : "").split("M").slice(1).map((d) => { const c = corners("M" + d), x = c.map((q) => q[0]), y = c.map((q) => q[1]); return { x: (Math.min(...x) + Math.max(...x)) / 2, w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) }; }).sort((q, r) => q.x - r.x), both = cols.filter(([f, m, back]) => f.h && Math.max(m.h, back.h));
  const amiss = both.filter(([f, m, back], i) => !parted[i] || Math.abs(parted[i].x - f.x) > 0.002 || Math.abs(parted[i].w - f.w - 2) > 0.002 || Math.abs(parted[i].h - Math.min(f.h + 1, Math.max(m.h, back.h))) > 0.002);
  check("I a dark line parts the students' bar from the units behind it, and never rises above them", both.length > 50 && parted.length === both.length && !amiss.length && hair === hair.parentNode.firstElementChild && /\.cfr-gap\{fill:color-mix\(in srgb,var\(--front-mark-mid\) 50%,var\(--front-near-foot\)\)\}/.test(styles), [both.length, parted.length, amiss.length].join(" "));
  /* on any screen: every edge on a whole dot, that line's too */
  const blurred = [1, 1.25, 1.5, 2, 3].filter((d) => { s.w.devicePixelRatio = d; resize(s, 1440); const all = s.$$('.cfr-ridge>path,.cfr-zero').flatMap((n) => n.tagName === "rect" ? [Number(n.getAttribute("y")), Number(n.getAttribute("height"))] : nums(n.getAttribute("d"))); return all.length < 1000 || all.some((v) => Math.abs(v * d - Math.round(v * d)) > 0.002 * d); });
  s.w.devicePixelRatio = 1; resize(s, 1440);
  check("I ⭐ every edge is on a whole dot of the screen, so none is blurred", !blurred.length && /\.cfr-range:not\(\.cfr-moving\) \.cfr-rise\{shape-rendering:crispEdges\}/.test(styles) && s.$(".cfr-range svg").style.width === "1440px", blurred.join(" "));
  /* the colors: light on the color of each measure's own mark, and nothing new */
  const LIGHT = Object.fromEntries(["s", "a", "t"].map((k, i) => { const m = new RegExp("--cfr-" + k + ":color-mix\\(in srgb,var\\(--front-lit\\) (\\d+)%,var\\(--front-mark-" + ["near", "mid", "far"][i] + "\\)\\)").exec(styles); return [k, m && Number(m[1])]; }));
  const wears = ["s", "a", "t"].every((k, i) => LIGHT[k] && styles.includes("[data-cfr-look~=bars] #cfr-m" + (i + 1) + " stop{stop-color:var(--cfr-" + k + ")!important}") && styles.includes("[data-cfr-look~=bars] [data-cfr-ridge=" + k + "]>svg>path{fill:var(--cfr-" + k + ")!important}") && s.$$(".cfr-ridge-" + k + '>path[fill="url(#cfr-m' + (i + 1) + ')"]').length === 115 && new RegExp('k: "' + k + '",[^}]*mark: "' + ["near", "mid", "far"][i] + '"').test(SOURCE));
  check("I ⭐ each bar and its mark wear one color, the lit face of its own mountains", wears, JSON.stringify(LIGHT));
  /* 3 to 1 on the lightest sky a bar has stood on, measured on a window 2,560 wide; tests/cobi_front_contrast.js measures the sky itself */
  const page = read("index.html"), token = (n, dark) => { const all = [...page.matchAll(new RegExp("--" + n + ":\\s*(#[0-9A-Fa-f]{6})", "g"))].map((m) => m[1]); return dark ? all[all.length - 1] : all[0]; };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), lum = (c) => c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
  const faint = [["#1E5293", false], ["#1B487D", true]].flatMap(([sky, dark]) => ["s", "a", "t"].map((k, i) => { const lit = rgb(token("front-lit", dark)), ink = rgb(token("front-mark-" + ["near", "mid", "far"][i], dark)); return [k + (dark ? " dark" : " light"), (lum(lit.map((v, q) => v * LIGHT[k] / 100 + ink[q] * (1 - LIGHT[k] / 100))) + 0.05) / (lum(rgb(sky)) + 0.05)]; }));
  check("I ⭐ each of the three stands out from the sky at 3 to 1 or better, light and dark", faint.every((f) => f[1] >= 3), faint.map((f) => f[0] + " " + f[1].toFixed(2)).join(", "));
  /* the marks beside the three large figures are the only legend */
  const marksOf = (q) => q.$$(".cfr-lead [data-cfr-ridge]>svg>path").map((n) => n.getAttribute("d")), PEAKS = "M1 14L9 4L12.5 8L17 2L27 14Z", across = (d) => { const x = corners(d).map((c) => c[0]); return Math.max(...x) - Math.min(...x); };
  const small = marksOf(s), square = small.every((d) => { const c = corners(d); return c.length === 5 && c[0][0] === c[1][0] && c[3][0] === c[4][0] && c[1][1] === c[3][1] && c[0][1] === c[4][1]; });
  check("I ⭐ in Bars the marks beside the figures are bars, narrowest for students and widest for transcribed", small.length === 3 && square && across(small[0]) < across(small[1]) && across(small[1]) < across(small[2]), small.join(" "));
  lost = [BIG, BARE, COLLEGES[60], COLLEGES[114]].map((n) => follows(n, new RegExp("^" + district[n].replace(/[.()]/g, "\\$&") + "$"), 1)).filter(Boolean);
  check("I ⭐ on the bars they follow it too, with the district's name and no skyline", !lost.length && !/Skyline/.test(tellsOf(BIG).all), lost.join(" | "));
  /* the outline is the outer edge of the three together: at each bar's side it stands a pixel above the tallest that is as wide */
  const ajar = BY_DISTRICT.filter((n, i) => {
    tellsOf(n); const d = s.$(".cfr-pick").getAttribute("d"), p = corners(d), c = cols[i], level = (x) => Math.min(...p.slice(1).map((b, j) => b[1] === p[j][1] && x > Math.min(b[0], p[j][0]) && x < Math.max(b[0], p[j][0]) ? b[1] : Infinity));
    return (d.match(/M/g) || []).length !== 1 || !/Z$/.test(d) || c.some((b, r) => { const h = Math.max(...c.slice(r).map((o) => o.h)); return b.h && [-1, 1].some((side) => Math.abs(level(b.x + side * (b.w / 2 + 0.9)) - (b.foot - h - 1)) > 0.01); });
  });
  check("I ⭐ one white outline goes around the college's three bars together", !ajar.length, ajar.slice(0, 4).join(", "));
  point(s, "pointermove", up[3].x, "mouse", 10); const high = words(s.$(".cfr-tip b")); point(s, "pointermove", up[3].x, "mouse", 895);
  check("I the whole height of a column answers, however low its bars", high === short[up[3].says] && words(s.$(".cfr-tip b")) === high, high);
  check("I ⭐ fewer than ten students reads the same on the bars, with no units", /^\S.*, Fewer than 10 students served\. /.test(tellsOf(SEVEN).slider) && !/\b7\b|\b60\b|units/.test(tellsOf(SEVEN).all) && /^\S.*, Fewer than 10 students served\. /.test(tellsOf(TWO).slider), tellsOf(SEVEN).all);
  press(s, "Escape", R);
  check("I Escape puts the college down on the bars", s.$(".cfr-tip").hidden && !s.$(".cfr-pick").hasAttribute("d"));
  const walk = (key, times) => { for (let i = 0; i < (times || 1); i++) press(s, key, R); return R.getAttribute("aria-valuetext").split(", ")[0].split(". ")[0] + " " + R.getAttribute("aria-valuenow"); };
  check("I ⭐ the arrow keys walk the bars by district, and the slider says so", R.getAttribute("aria-label") === "Colleges, by district" && walk("Home") === BY_DISTRICT[0] + " 1" && walk("ArrowRight", 2) === BY_DISTRICT[2] + " 3" && walk("ArrowLeft") === BY_DISTRICT[1] + " 2" && walk("PageUp") === BY_DISTRICT[11] + " 12" && walk("End") === BY_DISTRICT[114] + " 115" && R.getAttribute("aria-valuetext").endsWith(". " + district[BY_DISTRICT[114]]), R.getAttribute("aria-valuetext"));
  s.$('.cfr-say[data-cfr-ridge="a"]').click();
  check("I a measure pressed above comes forward on the bars", s.d.documentElement.getAttribute("data-cfr-ridge") === "a" && s.$$(".cfr-name").length === 115 && marksOf(s).join() === small.join() && /\[data-cfr-ridge=a\] \.cfr-ridge:not\(\.cfr-ridge-a\)/.test(styles));
  s.$('.cfr-say[data-cfr-ridge="a"]').click();
  check("I the line under the range says what a column is", words(s.$(".cfr-cap")) === "Each column is a college, by district.");

  s.w.location.hash = "#our-process"; await wait(5);
  const away = [lookOf(s), s.$$(".cfr-name").length, /\[data-cfr-state=inside\] \.cfr-how\{display:none\}/.test(styles)];
  s.w.location.hash = "#dashboard"; await wait(5);
  check("I inside a view the range is the mountains of before, and Today comes back as it was left", same(away, [null, 0, true]) && lookOf(s) === "bars names" && s.$$(".cfr-name").length === 115 && s.$$(".cfr-zero").length === 1, JSON.stringify(away) + lookOf(s));
  how(s, "names").click();
  check("I bars alone have no names under them", lookOf(s) === "bars" && !s.$$(".cfr-name").length && barsOf(s, "s")[0].foot > zero && Math.max(...barsOf(s, "s").map((b) => b.h)) > tallest[0]);
  const alone = R.querySelector("svg").innerHTML;
  how(s, "mountains").click();
  check("I ⭐ back to the mountains is today's view, mark for mark", markup(s) === asDrawn && !s.d.documentElement.hasAttribute("data-cfr-look") && pressedNow(s) === "false true false" && words(s.$(".cfr-cap")) === "Each mountain is a college, north to south." && s.$$(".cfr-tag").length > 0);
  check("I ⭐ and the marks beside the figures are mountains again", same(marksOf(s), [PEAKS, PEAKS, PEAKS]), marksOf(s).join(" "));
  how(s, "names").click(); how(s, "names").click();
  check("I ⭐ and so is College names pressed twice", markup(s) === asDrawn && pressedNow(s) === "false true false");
  check("I ⭐ neither is remembered: nothing is written down, and the page opens on the mountains", kept() === keptAtFirst, keptAtFirst + " " + kept());

  /* a narrow window: twelve pixels a college, inside the range's own box */
  resize(s, 390);
  const phone = [s.$(".cfr-swipes"), s.$(".cfr-range svg").style.width];
  how(s, "names").click(); up = hung(s);
  check("I ⭐ on a narrow window the range is as wide as twelve pixels a college, and swipes in its own box", !phone[0] && !phone[1] && R.classList.contains("cfr-swipes") && parseFloat(s.$(".cfr-range svg").style.width) >= 12 * 115 && s.$(".cfr-tags").style.width === s.$(".cfr-range svg").style.width && up.every((n, i) => !i || n.x - up[i - 1].x >= 11.9) && /\.cfr-swipes\{overflow-x:scroll;overflow-y:hidden;touch-action:pan-x pan-y/.test(styles), s.$(".cfr-range svg").style.width);
  R.scrollLeft = 600; point(s, "pointerdown", 100, "touch"); point(s, "pointermove", 110, "touch");
  const swiped = s.$(".cfr-tip").hidden; point(s, "pointerup", 100, "touch");
  const under = up.slice().sort((a, b) => Math.abs(a.x - 700) - Math.abs(b.x - 700))[0];
  check("I ⭐ there a finger that moves is a swipe, and one that lifts has tapped the college under it", swiped && !s.$(".cfr-tip").hidden && words(s.$(".cfr-tip b")) === short[under.says] && parseFloat(s.$(".cfr-tip").style.left) >= 600 && parseFloat(s.$(".cfr-tip").style.left) <= 990, words(s.$(".cfr-tip b")) + " " + under.says);
  walk("End");
  check("I an arrow key brings a college outside the window into it", R.scrollLeft > 1000, String(R.scrollLeft));
  resize(s, 1024);
  check("I and so does a window too narrow for every name", R.classList.contains("cfr-swipes") && (how(s, "names").click(), !R.classList.contains("cfr-swipes")) && (how(s, "bars").click(), !R.classList.contains("cfr-swipes")));
  const slides = [1180, 1170].map((w) => { resize(s, w); how(s, "names").click(); const both = R.classList.contains("cfr-swipes"); how(s, "mountains").click(); up = hung(s); const free = !crowded().length, hills = R.classList.contains("cfr-swipes"); how(s, "names").click(); how(s, "bars").click(); return [both, hills, free].join(); });
  check("I ⭐ the smaller letters let every name stand without a swipe from 1,180 pixels up, none touching", same(slides, ["false,false,true", "true,true,true"]), slides.join(" "));
  check("I nothing broke", !s.errors.length, s.errors.join(" | "));
  s.close();

  /* the change itself, on a clock the test holds */
  const m = await open({ files: { "kb/reference/funding_college_map.json": LIST } }), M = m.$(".cfr-range"), start = markup(m);
  let next = null; m.w.requestAnimationFrame = (f) => { next = f; return 1; }; m.w.cancelAnimationFrame = () => { next = null; };
  const tick = (t) => { const f = next; next = null; if (f) f(t); return !!next; }, near = (a, b, d) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= d);
  const table = m.$("#cfr-colleges"); let top = 2700; table.getBoundingClientRect = () => ({ top });
  const from = shapes(m, "t"); how(m, "bars").click(); tick(1000);
  const waits = table.style.visibility;
  const first = shapes(m, "t");
  check("I ⭐ the mountains themselves become the bars: the same shapes, from where they stood", first.every((a, i) => a.n === from[i].n && near(a.v, from[i].v, 0.11)) && M.classList.contains("cfr-moving"), first.length);
  tick(1350);
  const mid = shapes(m, "t"), wide = (a) => Math.max(...a.q.map((v) => v[0])) - Math.min(...a.q.map((v) => v[0]));
  const turning = marksOf(m);
  check("I ⭐ and the marks beside the figures turn with them", turning.every((d) => d !== PEAKS && !small.includes(d) && across(d) < 26 && across(d) > 5) && /@keyframes cfr-lands\{from\{color:/.test(styles) && !/@keyframes [\w-]+\{from\{fill:/.test(styles) && /\.cfr-ridge>rect\{fill:currentColor\}/.test(styles), turning.join(" "));
  check("I ⭐ halfway they are between the two, narrower and on their way", mid.every((a, i) => a.n === from[i].n && wide(a) < wide(from[i]) && wide(a) > 9) && tick(1690) && M.classList.contains("cfr-moving"));
  const more = tick(1705);
  check("I ⭐ after seven tenths of a second they are the bars a calm reader has at once", !more && !M.classList.contains("cfr-moving") && M.querySelector("svg").innerHTML === alone && !m.$(".cfr-comes,.cfr-goes") && same(marksOf(m), small));
  const back = table.style.visibility; top = 300;
  how(m, "mountains").click(); tick(2000); const seen = table.style.visibility; top = 2700;
  tick(2200); how(m, "names").click(); tick(2300); tick(2500); how(m, "names").click(); how(m, "bars").click(); tick(2600); tick(2700); how(m, "mountains").click(); tick(3000); tick(3300);
  const settled = tick(3701);
  check("I ⭐ pressed again halfway it turns from where it is, and ends as today's view", !settled && markup(m) === start && same(marksOf(m), [PEAKS, PEAKS, PEAKS]) && !m.errors.length, m.errors.join(" | "));
  how(m, "bars").click(); tick(4000); tick(4200); M.focus(); press(m, "Home", M);
  check("I the long table is out of the picture only while the range moves, and never where a reader can see it", waits === "hidden" && !back && !seen && !table.style.visibility, [waits, back, seen, table.style.visibility].join("|"));
  check("I an arrow key does not wait for it", !next && words(m.$(".cfr-tip b")) === BY_DISTRICT[0] && M.querySelector("svg").innerHTML.replace(/ d="[^"]*"(?=><\/path><\/g>$)/, "") === alone, words(m.$(".cfr-tip b")));
  m.close();

  /* without the list the names on the page stand in, and without the skylines nothing offers to change them */
  const DIST = ROWS.map((r, i) => Object.assign({}, r, { district: "District " + "CAB"[i % 3] })), bare = await open({ before: calm, rows: DIST });
  how(bare, "names").click(); how(bare, "bars").click();
  const order = hung(bare).map((n) => DIST.find((r) => r.college === short[n.says]).district);
  check("I without the list of districts, the page's own names order the bars", order.length === 115 && order.join() === order.slice().sort().join() && !bare.errors.length, order.slice(0, 5).join(", "));
  bare.close();
}

(async function () {
  // ── A. the switch ──
  check("A the switch is on", /^ {2}var ON = true;$/m.test(SOURCE));
  const store = (v) => (w) => w.sessionStorage.setItem("cobiFront", v), isNew = (q) => q.F.on === true && q.d.documentElement.classList.contains("cfr-ready"), visit = (q) => q.w.sessionStorage.getItem("cobiFront");
  const plain = await open({}), again = await open({ before: store("old") }), back = await open({ at: "?front=new", before: store("old") });
  check("A ⭐ a plain address shows the new front, and nothing is written down for the visit", isNew(plain) && visit(plain) === null);
  check("A ?front=old holds for the visit, and ?front=new undoes it", again.F.on === false && !again.$(".cfr") && isNew(back) && visit(back) === "new");
  [plain, again, back].forEach((q) => q.close());
  // The one test on the old front. It goes, with the lines on ?front=old above, in the pull request that retires that front.
  const bareOld = await open({ at: "?front=old", without: ["cobi_front.js"] }), old = await open({ at: "?front=old", before: store("new") });
  const gap = firstDifference(whole(bareOld), whole(old));
  check("A ⭐ ?front=old is the page as it was, to the letter: its header, its side menu and its large cards", !gap && [".header .cobi-utility .cobi-ident-btn", ".cpl-sidebar nav.cpl-tabs", "#kpiSectionWrapper .kpi-card"].every((s) => old.$(s)), gap);
  check("A it wins over what the visit held, and the search box offers what it always did", old.F.on === false && visit(old) === "old" && old.w.CPL_QS_MORE === undefined && !old.$(".cfr-w"));
  old.$('nav.cpl-tabs [data-tab="governance"]').click();
  check("A and its side menu still opens a view", old.w.CPL_TABS.current() === "governance");
  [bareOld, old].forEach((q) => q.close());
  const OFF = SOURCE.replace("var ON = true;", "var ON = false;"), off = await open({ source: OFF }), asked = await open({ at: "?front=new", source: OFF });
  check("A turned off again, a plain address shows the old front and ?front=new the new one", off.F.on === false && !off.$(".cfr") && isNew(asked));
  [off, asked].forEach((q) => q.close());
  const inFrame = (search, framed) => { const win = { self: {} }; win.top = framed ? {} : win.self; win.window = win; const box = { window: win, location: { search, hash: "" }, document: { documentElement: {} }, sessionStorage: { getItem: () => null, setItem() {} } }; try { vm.runInNewContext(SOURCE, box); } catch (e) { /* no page to draw on here; the switch is read before that */ } return win.COBI_FRONT.on; };
  check("A a page framed by another keeps the old front, even when asked", inFrame("?framed=1", true) === false && inFrame("?framed=1&front=new", true) === false && inFrame("", false) === true);

  const sweep = Object.entries(require("../a11y.config.js").targets).filter(([, t]) => t.file === "index.html"), asks = ([, t]) => new URLSearchParams(t.query || "").get("front");
  check("A the accessibility sweep measures every COBI view on the front COBI opens with, and one target keeps the old one measured",
    sweep.length > 200 && sweep.filter(asks).map((t) => t[0] + " " + asks(t)).join() === "cobi-old-front old" && sweep.every((t) => asks(t) || t[1].mayHideBelow.includes(".cfr-menu")), sweep.filter(asks).map((t) => t[0]).join(" "));

  // A link someone holds, opened fresh: a view, a part of a view, a view Admin took off the menu, and the link a sign-in email carries.
  const held = [];
  for (const [at, tab, address] of [["#governance", "governance", "#governance"], ["#library/list", "library", "#library/list"], ["#raci", "raci", "#raci"], ["#dashboard/figures", "dashboard", "#dashboard/figures"], ["?cpl_return=memory%2Frulings#access_token=" + JWT + "&refresh_token=r1&expires_in=3600&token_type=bearer", "memory", "#memory/rulings"]]) {
    const q = await open({ at, nav: ADMIN });
    if (!isNew(q) || q.w.CPL_TABS.current() !== tab || q.w.location.hash !== address || q.d.documentElement.getAttribute("data-cfr-state") !== (tab === "dashboard" ? "home" : "inside") || q.errors.length) held.push(at.slice(0, 40) + " -> " + q.w.CPL_TABS.current() + " " + q.w.location.hash + " " + q.errors.join(" "));
    if (/token/.test(at)) check("A ⭐ the link a sign-in email carries signs the person in, on the view they left", words(q.$(".cfr-me")) === "Hi Curator" && !/access_token/.test(q.w.location.href), words(q.$(".cfr-me")) + " " + q.w.location.href);
    q.close();
  }
  check("A ⭐ a link someone holds opens its view under the new front, and the address stays as it was", !held.length, held.join(" | "));

  // A failure at the last step: everything has been moved by then.
  const without = await open({ without: ["cobi_front.js"] }), failed = await open({ fails: "kpi_history.json" });
  const left = firstDifference(whole(without), whole(failed));
  check("A ⭐ a failure while drawing puts the whole old front back, to the letter", failed.F.on === false && /made up/.test(String(failed.F.failed)) && !left, left);
  for (const q of [failed, without]) { q.$('nav.cpl-tabs [data-tab="vision-2030"]').click(); press(q, "Escape", q.d.body); q.d.body.click(); q.w.dispatchEvent(new q.w.Event("focus")); await wait(5); }
  const after = firstDifference(whole(without), whole(failed));
  check("A after a failure the search box and the old menu go on alone", failed.w.CPL_QS_MORE === undefined && failed.w.CPL_TABS.current() === "vision-2030" && !after, after);
  failed.close(); without.close();

  // ── H. the first moments: the page has arrived, and no script has set itself up yet ──
  const hold = (w) => {
    const d = w.document, add = d.addEventListener.bind(d), waiting = []; let at = "loading";
    Object.defineProperty(d, "readyState", { configurable: true, get: () => at });
    d.addEventListener = (kind, f, how) => { if (kind === "DOMContentLoaded") waiting.push(f); else add(kind, f, how); };
    w.letGo = () => { at = "complete"; waiting.splice(0).forEach((f) => f.call(d, new w.Event("DOMContentLoaded"))); return wait(120); };
  };
  const CARDS = [["cplHeadcount", "65,000", "Students served"], ["appliedUnits", "300,000", "Units of credit applied"], ["transcribedUnits", "150,000", "Units of credit transcribed"]], inCard = (i) => new RegExp('(data-card-key="' + CARDS[i][0] + '">\\s*<div class="kpi-number">)[^<]*');
  const cards = (h) => CARDS.reduce((s, c, i) => s.replace(inCard(i), (m, tag) => tag + c[1]), h), these = (...i) => i.map((n) => CARDS[n].slice(1));
  const stood = (q) => q.$$(".header > .cfr-still .cfr-fig").map((f) => [words(q.$(".cfr-big", f)), words(q.$(".cfr-say", f))]);
  const slow = await open({ before: hold, body: cards }), quick = await open({ body: cards });
  check("H ⭐ while the page loads, the sky, the logo and the three figures stand in the band, the numbers read from the old cards",
    slow.$$(".cfr-still").length === 1 && slow.$(".header > .cfr-still > .cfr-sky") && /cobi_logo_on_blue/.test(slow.$(".cfr-still .cfr-mark img").src) && same(stood(slow), these(0, 1, 2)), JSON.stringify(stood(slow)));
  check("H nothing in it acts, a screen reader passes over it, and no average stands before the figures are in",
    !slow.$(".cfr-still :is(a,button,input,select,summary,[href],[tabindex],[role],[onclick],[data-cfr-home])") && slow.$(".cfr-still").getAttribute("aria-hidden") === "true" && slow.$$(".cfr-under").length === 3 && slow.$$(".cfr-under").every((n) => slow.w.getComputedStyle(n).visibility === "hidden" && !/[1-9]/.test(n.textContent)) && /\.cfr-still\{[^}]*pointer-events:none/.test(SOURCE));
  /* after every step that changes the band, a reader sees the still or the front's own figures: never both, never neither */
  const steps = [];
  new slow.w.MutationObserver(() => steps.push((slow.$(".cfr-still") ? "the still" : "no still") + ", " + slow.$$(".header > .cfr-lead .cfr-fig").length)).observe(slow.$(".header"), { childList: true });
  await slow.w.letGo();
  const later = firstDifference(whole(quick), whole(slow));
  check("H ⭐ the front takes it away in the same step that draws the three figures, and leaves no trace of it", steps.includes("no still, 3") && steps.every((s) => s === "the still, 0" || s === "no still, 3") && isNew(slow) && !later, steps.join(" | ") + " " + later);
  [slow, quick].forEach((q) => q.close());
  /* the page has come as far as the middle of the third number */
  const partly = await open({ before: hold, body: (h) => { const all = cards(h), m = inCard(2).exec(all); return all.slice(0, m.index + m[1].length + 4); } }), first = stood(partly), third = partly.$('[data-card-key="' + CARDS[2][0] + '"] .kpi-number');
  third.textContent = CARDS[2][1]; third.insertAdjacentHTML("afterend", "<div>The next line</div>"); await wait(60);
  check("H ⭐ a number that is still arriving waits until it is whole", same(first, these(0, 1)) && same(stood(partly), these(0, 1, 2)), JSON.stringify([first, stood(partly)]));
  partly.close();
  const lacking = await open({ before: hold, body: (h) => cards(h).replace(inCard(1), "$1TBA") });
  check("H a number that is not there is left out, never zero", same(stood(lacking), these(0, 2)), JSON.stringify(stood(lacking)));
  lacking.close();
  const unfronted = await open({ without: ["cobi_front.js"] }), broken = await open({ before: hold, fails: "kpi_history.json" }), was = stood(broken).length;
  await broken.w.letGo();
  const trace = firstDifference(whole(unfronted), whole(broken));
  check("H ⭐ a failure while drawing takes it away too, and the old front shows", was === 3 && broken.F.on === false && !trace, was + " " + trace);
  [unfronted, broken].forEach((q) => q.close());
  const cannot = await open({ before: (w) => { hold(w); w.eval("Number.prototype.asWas = Number.prototype.toLocaleString; Number.prototype.toLocaleString = function () { throw new Error('made up'); };"); } }), noStill = !cannot.$(".cfr-still");
  cannot.w.eval("Number.prototype.toLocaleString = Number.prototype.asWas; delete Number.prototype.asWas;"); await cannot.w.letGo();
  check("H a failure in the still itself leaves the plain band, and the front is drawn as ever", noStill && isNew(cannot) && cannot.$$(".cfr-fig").length === 3 && !cannot.errors.length, cannot.errors.join(" "));
  cannot.close();

  // ── B. the menu, C. the controls, D. the figures: the code's own arrangement ──
  const p = await open({ body: (h) => h.replace('data-tab="activities-projects">Activities</button>', '$&<button class="cpl-tab" data-tab="made-up-view">A View Made Up</button>').replace('<div class="cpl-tab-pane active" id="tab-dashboard"', '<div class="cpl-tab-pane" data-tab="made-up-view"><p>Made up</p></div>$&') });
  check("the page draws with no error", p.F.on && !p.F.failed && !p.errors.length, String(p.F.failed) + " " + p.errors.join(" | "));
  let bad = agree(p);
  check("B ⭐ every view of the old menu is in the new one: same name, address, group and order", !bad.length && Object.values(newMenu(p)).flat().length > 35, bad.join("; "));
  const all = Object.values(newMenu(p)).flat(), made = all.find((v) => v.name === "A View Made Up");
  // Resource Links beside All views (Sam, 2026-12-31): the list is resource_links.js's own, and a phone finds it in Views.
  const res = p.$('.cfr-menu [data-cfr-open="links"]');
  check("B ⭐ Resource Links stands on the menu, just before All views", res && words(res) === "Resource Links" && res.nextElementSibling && words(res.nextElementSibling) === "All views" && p.$('#cfr-panel-views > [data-cfr-open="links"]'));
  p.w.eval(read("resource_links.js")); res.click();
  check("B ⭐ it opens the list, What is CPL? first, each item with its line", !p.$("#cfr-panel-links").hidden && words(p.$("#cfr-panel-links li button")) === "What is CPL?" && p.$$("#cfr-panel-links li").length === 10 && p.$$("#cfr-panel-links li").every((li) => words(li.children[1])) && res.getAttribute("aria-expanded") === "true" && res.getAttribute("aria-controls") === "cfr-panel-links");
  res.click();
  check("B and the same word closes it", p.$("#cfr-panel-links").hidden && res.getAttribute("aria-expanded") === "false");
  check("B a view with no written line shows by its name", made && made.line === "" && made.href === "#made-up-view", JSON.stringify(made));
  check("B every other view has a line on what it holds, on its hover", all.filter((v) => !v.line && v !== made).length === 0, all.filter((v) => !v.line).map((v) => v.name).join(", "));
  check("B ⭐ the panel shows names alone: no line stands under a view", !p.$("#cfr-panel-views li span:not(.cfr-vh)") && p.$$("#cfr-panel-views li").every((li) => words(li).split(" ").length <= 10), words(p.$("#cfr-panel-views li")));
  const before = p.$$('nav.cpl-tabs a[target="_blank"]').map((x) => x.getAttribute("href")), apart = p.$$('a.cfr-w[target="_blank"]').filter((x) => !x.closest("#cfr-panel-links") || !/opens in a new tab/.test(x.textContent));   // Resource Links leads away, and says so
  check("B no link opens a separate tab that did not before, and one that does says so", before.length > 3 && apart.length >= before.length && apart.every((x) => before.includes(x.getAttribute("href"))) && apart.filter((x) => !x.closest("[aria-hidden]")).every((x) => /opens in a new tab/.test(x.textContent)), apart.map((x) => x.getAttribute("href")).join(", "));
  const tabs = all.filter((v) => v.href[0] === "#").map((v) => v.href.slice(1)), missed = [], lost = [];
  for (const t of tabs) {
    p.$('.cfr-menu [data-cfr-open="all"]').click();
    p.$('#cfr-panel-views a[data-cfr-tab="' + t + '"]').click();
    const pane = p.$('.cpl-tab-pane[data-tab="' + t + '"]');
    if (p.w.CPL_TABS.current() !== t || !pane || !pane.classList.contains("active") || p.d.documentElement.getAttribute("data-cfr-state") !== "inside" || !p.$("#cfr-panel-views").hidden || p.d.activeElement !== p.$("main.cpl-main")) missed.push(t);
  }
  check("B ⭐ every view opens from the new menu, the menu closes, and focus is on the view", tabs.length > 30 && !missed.length, missed.join(", "));
  for (const t of tabs) {
    p.w.location.hash = "#" + t; await wait(2);
    const word = p.$(".cfr-menu [aria-current]"), mine = p.$('.cfr-shelf a[aria-current="page"]');
    if (p.w.CPL_TABS.current() !== t || !word || !mine || mine.getAttribute("href") !== "#" + t) lost.push(t);
  }
  check("B ⭐ every view opens from its old address, with its group marked and its neighbors beside it", !lost.length, lost.join(", "));
  p.$('nav.cpl-tabs [data-tab="budget"]').setAttribute("data-nav-hidden", "1"); await wait(5);
  p.w.location.hash = "#budget"; await wait(5);
  check("B a view off the menu still opens from its address and shows by its own name", p.w.CPL_TABS.current() === "budget" && words(p.$(".cfr-shelf")) === "Budget" && !p.$('.cfr-menu [aria-current]') && !p.F.menu().groups.some((g) => g.items.some((v) => v.key === "budget")));
  p.$('nav.cpl-tabs [data-tab="budget"]').removeAttribute("data-nav-hidden"); await wait(5);
  check("B and it is back the moment the old menu shows it", p.F.menu().groups.some((g) => g.items.some((v) => v.key === "budget")));

  p.$(".cfr-mark").click(); await wait(5);
  check("the logo goes back to Today", p.w.CPL_TABS.current() === "dashboard" && p.d.documentElement.getAttribute("data-cfr-state") === "home" && words(p.$('.cfr-menu [aria-current="page"]')) === "Today");

  const ONE = [["#cobiQsSlot", ".cfr-bar"], ["#qs-input", ".cfr-bar"], [".cobi-ident-btn", "#cfr-panel-me"], [".cobi-theme select", "#cfr-panel-me"], ["#cobiAboutBtn", "#cfr-panel-me"], ["#cobiPaintingLink", "#cfr-panel-me"], ["#refreshBtn", "#cfr-panel-me"], [".last-updated", "#cfr-panel-me"], [".cobi-alpha-note", ".cfr-foot"], ["#cplPathChart", "#cfr-path"], [".ca-card", "#cfr-colleges"]];
  const astray = ONE.filter(([s, home]) => p.$$(s).length !== 1 || !p.$(s).closest(home));
  check("C ⭐ each control is moved, never copied: one of each, in its new place", !astray.length, astray.map((a) => a[0] + " x" + p.$$(a[0]).length).join(", "));
  p.$('.cfr-bar [data-cfr-open="me"]').click();
  const pick = p.$(".cobi-theme select"), value = Array.from(pick.options).map((x) => x.value).find((v) => /dark/i.test(v)); pick.value = value; pick.dispatchEvent(new p.w.Event("change", { bubbles: true }));
  check("C the theme still changes from its new place", p.d.documentElement.getAttribute("data-theme") === "dark", value);
  p.$("#cobiAboutBtn").click();
  check("C About still opens its panel, and the account stays open around it", p.$("#cobiAboutPanel").classList.contains("open") && !p.$("#cfr-panel-me").hidden);
  p.$("#cfr-panel-me .cfr-row").click();
  check("C a click on a row of the panel leaves it open", !p.$("#cfr-panel-me").hidden);
  await wait(5);
  check("C signed out, the account opens on the sign-in", p.$(".cobi-ident-btn").getAttribute("aria-expanded") === "true");
  check("C Refresh figures keeps its own handler, and its hover says what it reads", /cobiTriggerRefresh/.test(p.$("#refreshBtn").getAttribute("onclick")) && words(p.$("#refreshBtn")) === "Refresh figures" && /MAP platform/.test(p.$("#refreshBtn").title));
  check("C ⭐ the account panel explains none of its controls", !p.$("#cfr-panel-me .cfr-note"));
  check("C the page's own date is the one shown", /^Dashboard last updated: /.test(words(p.$("#cfr-panel-me .last-updated"))));
  press(p, "Escape");
  check("F Escape closes a panel and gives focus back to its word", p.$("#cfr-panel-me").hidden && p.d.activeElement === p.$('.cfr-bar [data-cfr-open="me"]'));

  p.$('.cfr-menu [data-cfr-open="all"]').click(); p.$("main.cpl-main").click();
  check("F a click outside a panel shuts it", p.$("#cfr-panel-views").hidden);
  const foot = p.$('.cfr-dock [data-cfr-open="all"]'), site = p.$("#cfr-panel-views .cfr-site");
  foot.click(); site.click();
  check("B on a phone the site stands first under Views and opens the Sites, and Escape goes back to the bar at the foot", words(site) === "Credit for Prior Learning Initiative" && p.$("#cfr-panel-views").hidden && !p.$("#cfr-panel-site").hidden && p.$$("[data-cfr-site]").length === 5 && (press(p, "Escape"), p.$("#cfr-panel-site").hidden && p.d.activeElement === foot), words(site) + " " + p.$$("[data-cfr-site]").length);

  const css = p.$("#cobi-front-css").textContent, band = p.$(".header"), under = () => (/--cfr-under:(\d+)px/.exec(p.$$("head style").map((x) => x.textContent).filter((t) => t.length < 300).join(" ")) || [])[1];
  const scrolledBy = (y) => { band.getBoundingClientRect = () => ({ bottom: 244 - y }); p.w.dispatchEvent(new p.w.Event("scroll")); return under(); };
  const feet = [0, 100, 600, 0].map(scrolledBy);
  check("C ⭐ a side panel starts at the band's foot, and at the top of the window once the band has scrolled away", same(feet, ["244", "144", "0", "244"]), feet.join(", "));
  const PANELS = sidePanels(), named = (/html\.cfr-on :is\(([^)]*)\)\{--cfr-under/.exec(SOURCE) || [])[1] || "", takes = css.split("}").filter((r) => /top:var\(--cfr-under,0px\)/.test(r)).join(" ");
  const placed = (x) => named.includes("." + x.name) && takes.includes("." + x.name);
  check("C ⭐ every side panel a view opens is one of them (a new one goes in the list of underBand() in cobi_front.js, and in a rule there that gives it that top)", PANELS.length > 4 && PANELS.every(placed), PANELS.map((x) => x.name + (placed(x) ? "" : " MISSING (" + x.file + ")")).join(", "));
  check("C ⭐ a panel that narrows the page does not narrow the band", /body\.cplpw-panel-on>\.header\{margin-right:calc\(-1\*min\(520px,100vw\)\)\}/.test(css) && /html\.cfr-on\.sbar-open \.header\{margin-right:calc\(-1\*var\(--sierra-bar-w,420px\)\)\}/.test(css) && /body\.cplpw-panel-on \{ margin-right:min\(520px, 100vw\)/.test(read("cpl_pathways.js")) && /html\.sbar-open body \{ margin-right:var\(--sierra-bar-w, 420px\)/.test(read("sierra/sidebar.js")));
  const isUp = () => p.d.documentElement.classList.contains("cfr-up"), up = Number((/html\.cfr-on\.cfr-up \.header\{z-index:(\d+)\}/.exec(css) || [])[1]);
  p.$('.cfr-menu [data-cfr-open="all"]').click(); const raised = isUp(); press(p, "Escape");
  check("C what opens from the band lies over a side panel, and the band goes back when it shuts", raised && !isUp() && PANELS.every((x) => up > x.z), up + " over " + PANELS.map((x) => x.z).join(", "));
  const phone = css.slice(css.indexOf("@media(max-width:900px){"), css.indexOf("@media(max-width:560px)")), stands = phone.split("}").filter((r) => /\{bottom:(?:var\(--cfr-dock\)|calc\(var\(--cfr-dock\) \+ \d+px\))!important$/.test(r)).join(" ");
  check("C ⭐ on a phone, what a view keeps at the foot of the window stands on the four words", [".cdd-panel", ".cmf-cview", ".ccl-move", ".cplpw-gbar-host", ".lib-bbar", ".lib-fbar", "#tab-csm-workspace .drawer", ".sbar-chip", ".cst-pop", ".cplpw-assist-toast"].every((c) => stands.includes(c)) && /--cfr-dock:calc\(61px/.test(phone), stands);
  check("C the last line of every view clears Sierra's button, which keeps an edge on the blue", /html\.cfr-on\.sbar-chip-on \.cfr-foot\{padding-bottom:calc\(var\(--cfr-dock,0px\) \+ 80px\)\}/.test(css) && /html\.cfr-on \.sbar-chip\{border:1px solid /.test(css) && read("sierra/sidebar.js").includes("sbar-chip-on") && phone.includes("--cfr-dock:"));
  const paper = css.slice(css.indexOf("@media print{"));
  check("C on paper the band keeps its blue, or its white words would be lost, and what acts is left out", /\.header\{[^}]*print-color-adjust:exact\}/.test(paper) && [".cfr-range", ".cfr-cap", ".cfr-menu", ".cfr-dock", ".cfr-me", "#cobiQsSlot", ".cfr-yr"].every((c) => paper.includes(c)), paper.slice(0, 200));

  const lead = p.$$(".cfr-fig").map(lines);
  /* the microcopy standard (Sam, 2026-12-29: "Stop overexplaining in COBI's UI") */
  const long = p.$$(".cfr button, .cfr-menu button, .cfr-panel button, .cfr-week button").filter((n) => !n.matches("[data-cfr-college]")).map((n) => words(n)).filter((t) => t.split(" ").length > 4 && !["Credit for Prior Learning Initiative", "Claude + KB Cheat Sheet"].includes(t));
  check("D ⭐ no button on the front page runs past four words, a name aside", long.length === 0, long.join(" | "));
  check("D ⭐ the page does not explain its own picture, controls or counts", !/In front, students served|keeps it for your next visit|Each change compares|An empty place means|the way to \d/.test(p.$$(".header, .cfr").map((n) => n.textContent).join(" ")));
  check("D ⭐ the three figures are the page's own, with the workplan's goals", same(lead, ["65,000 students served, by college | Students served | 26% of 250,000 by 2030", "300,000 units of credit applied, by college | Units of credit applied | 40% of at least 750,000 by 2030 4.6 per student", "150,000 units of credit transcribed, by college | Units of credit transcribed | 20% of 750,000 by 2030 2.3 per student"]), JSON.stringify(lead));
  /* Sam, 2026-12-30: "show the average per student applied and transcribed units under the headline number along with what's there now" */
  const averages = (q) => q.$$(".cfr-fig").map((f) => words(q.$(".cfr-under > .cfr-per", f)) || ""), asIs = Object.assign({}, p.w.CPL_DATA.kpis);
  const withFigures = (k) => { Object.assign(p.w.CPL_DATA.kpis, asIs, k); p.$("[data-cfr-ahead]").click(); const year = averages(p).join(""); p.$("[data-cfr-ahead]").click(); return averages(p).concat(year); };
  const NOW = withFigures({ cumulative_students: "64,991", eligible_units: "317,161", transcripted_units: "154,260" }), other = withFigures({ cumulative_students: "10,000", eligible_units: "123,456", transcripted_units: "10,400" });
  check("D ⭐ the averages follow the figures above them: units over students served, to one decimal, and none under the students themselves", same(NOW, ["", "4.9 per student", "2.4 per student", ""]) && same(other, ["", "12.3 per student", "1.0 per student", ""]) && !/\d per student/.test(SOURCE), JSON.stringify([NOW, other]));
  const NO = ["", "", "", ""], bare = [withFigures({ cumulative_students: "0" }), withFigures({ eligible_units: "0", transcripted_units: "0" }), withFigures({ transcripted_units: "3" })];
  const gone = [withFigures({ cumulative_students: undefined }), withFigures({ cumulative_students: "TBA" })];
  check("D ⭐ a zero or a missing count shows no average, never a zero or a dash", same(bare, [NO, NO, ["", "4.6 per student", "", ""]]) && same(gone, [["", "", ""], ["", "", ""]]) && !/NaN|Infinity/.test(p.$(".cfr-lead").textContent), JSON.stringify([bare, gone]));
  Object.assign(p.w.CPL_DATA.kpis, asIs); withFigures({});
  check("D on a phone the average stands at the end of the goal's line, and shows", /\.cfr-under\{display:flex;flex-wrap:wrap;justify-content:space-between/.test(phone) && /\.cfr-per\{position:static\}/.test(phone) && !/\.cfr-(?:per|under)\b[^{}]*\{[^}]*(?:display:none|visibility:hidden)/.test(css.replace(/[^{}]*\.cfr-still[^{}]*\{[^}]*\}/g, "")));
  const sizes = css.match(/\.cfr-big\{[^}]*font[^}]*\}/g) || [];
  check("D the three stand at one size: one class, no size of their own", p.$$(".cfr-fig .cfr-big").length === 3 && p.$$(".cfr-big,.cfr-big *").every((n) => !n.hasAttribute("style")) && sizes.length === 2 && !/cfr-fig:(?:nth|first|last)/.test(css), sizes.join(" "));
  p.$("[data-cfr-ahead]").click();
  check("D See 2030 shows the goals, and Back to today the figures", same(p.$$(".cfr-big a").map((a) => a.firstChild.data), ["250,000", "750,000", "750,000"]) && p.d.documentElement.getAttribute("data-cfr-year") === "2030" && (p.$("[data-cfr-ahead]").click(), p.$(".cfr-big a").firstChild.data === "65,000" && !p.d.documentElement.hasAttribute("data-cfr-year")));

  const start = p.F._growthStart(HISTORY);
  check("D ⭐ growth counts from the first day kept: a fall in the middle that is later made up does not move it", start.date === "2026-06-01" && HISTORY.some((r, i) => i && r.students < HISTORY[i - 1].students * 0.9) && HISTORY[HISTORY.length - 1].students > HISTORY[0].students, start.date);
  check("D the label names the month, and its year once today is in another one", p.F._monthName("2026-04-14", "2026-12-28") === "April" && p.F._monthName("2026-04-14", "2027-01-02") === "April 2026");
  const grown = p.$$(".cfr-figs > div").map(lines);
  check("D ⭐ growth is today less that day, dated", same(grown, ["Students since June | +5,000 | 110 colleges, up from 100", "Units applied since June | +60,000 | 4.6 per student, up from 4.0", "Units transcribed since June | +30,000 | 50% of units applied", "Savings since June | +$186M | $486M in all, $2.0 billion over 20 years"]), JSON.stringify(grown));
  check("D the plus stands clear of the dollar sign", p.$$(".cfr-figs .cfr-plus").length === 1 && /\.cfr-plus\{margin-right:\.\d+em\}/.test(css));
  const heads = p.$$("#cfr-figures thead th[title]").map((t) => t.title);
  check("D ⭐ the method stands on the columns' hover, off the page, and calls no change a month's work", heads.length === 3 && /^December \d+, 2026, less the last figure kept 1 day before$/.test(heads[0]) && /30 days before$/.test(heads[2]) && !p.$("#cfr-figures .cfr-note") && !/month/i.test(words(p.$("#cfr-figures"))), heads.join(" | "));
  check("D growth names the first day kept on its hover", p.$$(".cfr-figs h2").every((h) => h.title === "Counted from June 1, 2026"), p.$$(".cfr-figs h2").map((h) => h.title).join(" | "));
  const table = Object.fromEntries(p.$$(".cfr-table tbody tr").map((r) => [words(p.$("th", r)), p.$$("td", r).map(words)]));
  check("D ⭐ every change is today less the last day kept 1, 7 and 30 days back", same(table["Students served"], ["65,000", "+10", "+1,000", "+4,000"]) && same(table["Estimated savings"], ["$486M", "+$186M", "+$186M", "+$186M"]) && same(table["Colleges with a Veteran Star"], ["93", "+3", "no change", "+3"]), JSON.stringify(table["Students served"]) + JSON.stringify(table["Colleges with a Veteran Star"]));
  check("D a figure COBI had not begun to keep reads new, never a zero", same(table["College pathways with CPL"], ["2,663", "new", "new", "new"]), JSON.stringify(table["College pathways with CPL"]));
  const C = p.F._colleges(), by = (n) => C.find((c) => c.name === n);
  const PLACES = { "Napa Valley College": "Napa Valley", "Irvine Valley College": "Irvine Valley", "Imperial Valley College": "Imperial Valley", "San Bernardino Valley College": "San Bernardino Valley", "Monterey Peninsula College": "Monterey Peninsula", "Los Angeles Trade Technical College": "LA Trade Technical", "College of the Siskiyous": "College of the Siskiyous", "MiraCosta College": "MiraCosta" };
  const cut = C.filter((c) => c.name.split(" ").some((w) => !/^(?:College|Community)$/.test(w) && !c.short.replace("LA", "Los Angeles").split(" ").includes(w))).map((c) => c.name + ": " + c.short);
  check("D ⭐ on the skyline a college keeps the whole place in its name (Napa Valley, never Napa)", Object.keys(PLACES).every((n) => by(n).short === PLACES[n]) && C.length === 115 && !cut.length, cut.join(", "));
  check("D ⭐ a college with fewer than ten students shows no count and no units", [NONE, TWO, SEVEN].every((n) => by(n).a === null && by(n).t === null) && by(TWO).s === 5 && by(SEVEN).s === 5 && by(NONE).s === null, JSON.stringify([by(NONE), by(TWO), by(SEVEN)].map((c) => [c.s, c.a, c.t])));
  const range = p.$(".cfr-range"), said = () => range.getAttribute("aria-valuetext"), at = (n) => { range.focus(); press(p, "Home", range); for (let i = 0; i < COLLEGES.indexOf(n); i++) press(p, "ArrowRight", range); return said(); };
  check("D the words for them: fewer than 10, and nothing for a college with none", /^\S.*, Fewer than 10 students served\. Skyline of /.test(at(SEVEN)) && at(NONE).startsWith(NONE + ". Skyline of ") && !/\b0\b|\b7\b|\b60\b/.test(at(SEVEN).split(". Skyline")[0]), at(SEVEN) + " | " + at(NONE));
  check("D a total under ten is not written out, and a zero is left out", at(BARE).startsWith(BARE + ", 254 students served, Fewer than 10 units applied. Skyline of "), at(BARE));
  check("F ⭐ the ridges walk from north to south by arrow key, each with its college, its figures and its summit", at(BIG).startsWith(BIG + ", 9,000 students served, 80,000 units applied, 70,000 units transcribed. Skyline of ") && !p.$(".cfr-tip").hidden && range.getAttribute("aria-valuenow") === "5" && range.getAttribute("aria-valuemax") === String(COLLEGES.length), said());
  press(p, "Escape", range);
  check("F Escape puts the college down", p.$(".cfr-tip").hidden);
  check("D a name stands on the ridges, and none on a college with nothing to stand on", p.$$(".cfr-tags>.cfr-tag").length > 0 && p.$$(".cfr-tags>.cfr-tag").length <= 10);
  const shown = p.$$(".cfr,.cfr-lead,.cfr-week").map((n) => n.textContent).join(" ");
  check("D ⭐ no funding figure anywhere on it", !/\$[\d,.]+[KMB]?[^.]{0,40}\b(?:funding|award|allocat|expend)|\b(?:funding|award|allocat|expend)\w*[^.]{0,40}\$[\d,.]+/i.test(shown) && !/implementation_funding|allocation|award_/.test(SOURCE) && /#tab-dashboard \.tab-teaser-grid/.test(css));

  const week = p.$$(".cfr-week p").map(words);
  check("E ⭐ the week in a sentence for each thing the colleges did, with its day", same(week, ["Butte College served 118 more students and Gavilan College 27.", "Laney College applied 1,294 more units of credit.", "Merritt College passed its first ten students and has now served 12.", "4 colleges moved forward since December 20."]) && p.$(".cfr-week").parentElement === p.$(".header"), JSON.stringify(week));
  check("E ⭐ the section below the figures is gone", !p.$(".cfr-home .cfr-week,.cfr-home #cfr-week") && !p.$$(".cfr-home h2").some((h) => /This week/.test(h.textContent)) && p.$$("#cfr-week").length === 1);
  p.$('.cfr-week [data-cfr-college="Gavilan College"]').click();
  check("E a college in the week opens its mountain", said().startsWith("Gavilan College, ") && p.d.activeElement === range && !p.$(".cfr-tip").hidden, said());
  check("E it names no college with nothing", !/\b0\b|no students|none|not yet/i.test(p.$(".cfr-week").textContent));

  for (const [part, id] of [["figures", "cfr-figures"], ["path", "cfr-path"], ["colleges", "cfr-colleges"]]) {
    p.w.CPL_TABS.navigate("dashboard"); p.$$(".cfr-fold").forEach((f) => { f.hidden = true; });
    p.w.CPL_TABS.navigate("dashboard", part); await wait(30);
    check("F #dashboard/" + part + " opens that part of Today", p.w.location.hash === "#dashboard/" + part && !p.d.getElementById(id).hidden && p.w.scrolledTo === id, p.w.location.hash + " " + p.w.scrolledTo);
  }
  p.$('.cfr-more [data-cfr-fold="figures"]').click(); p.$('.cfr-more [data-cfr-fold="figures"]').click();
  check("F a fold says whether it is open", p.$('.cfr-more [data-cfr-fold="figures"]').getAttribute("aria-expanded") === String(!p.$("#cfr-figures").hidden));
  const box = p.$("#qs-input"), type = async (t) => { box.value = t; box.dispatchEvent(new p.w.Event("input", { bubbles: true })); await wait(320); return p.$$(".qs-suggest-item").map(words); };
  const seen = await type("vision"), towns = await type(SEVEN.toLowerCase());
  check("F ⭐ the search box finds a view and a college by name", /^Vision 2030/.test(seen[0] || "") && (towns[0] || "").startsWith(SEVEN) && /fewer than 10 students/.test(towns[0]) && !/\b7\b/.test(towns[0]), JSON.stringify([seen[0], towns[0]]));
  await type("vision"); press(p, "Enter", box); await wait(10);
  check("F Enter opens the view it names", p.w.CPL_TABS.current() === "vision-2030", p.w.CPL_TABS.current());

  // ── I. on view ──
  const items = (q) => q.F.menu().groups.reduce((m, g) => m.concat(g.items), []), wall = (q) => q.$$(".cfr-hang figcaption a").map((n) => (items(q).find((v) => v.href === n.getAttribute("href")) || { key: "not on the menu" }).key);
  const hangs = (q) => q.$$(".cfr-hang figure").map((n) => n.className.replace("cfr-", ""));
  check("I ⭐ by default CPL Pathways has the large window, then College Collections, Credential Catalog, CPL Fact Sheet, the Library and Sierra", same(wall(p), ["cpl-pathways", "commons", "credential-catalog", "fact-sheet", "public-library", "sierra"]) && same(hangs(p), ["large", "side", "side", "third", "third", "third"]), wall(p) + " " + hangs(p));
  {
  const sky = items(p).find((v) => v.key === "skyview"), found = await type("skyview");
  check("I ⭐ SkyView is off the wall, and in the menu and the search box", !wall(p).includes("skyview") && sky && sky.name === "SkyView" && sky.href && /^SkyView/.test(found[0] || ""), JSON.stringify([sky, found[0]]));
  await type("");
  /* as the browser hangs them: twelve columns filled in order, the large one two rows deep where two stand beside it */
  const COLUMNS = { wide: 12, large: 7, side: 5, half: 6, third: 4 }, hung = (n) => Array.from({ length: n }, (x, i) => p.F._hangs(i, n).replace("cfr-", ""));
  const full = (n) => {
    const at = hung(n), rows = [0]; let r = 0;
    at.forEach((k) => { if (rows[r] + COLUMNS[k] > 12) { r++; rows[r] = rows[r] || 0; } rows[r] += COLUMNS[k]; if (k === "large" && n > 2) rows[r + 1] = 7; });
    return rows.every((c) => c === 12) && at.every((k, i) => (k === "large" || k === "wide") === (i === 0));
  };
  const short = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => !full(n));
  check("I ⭐ from one to eight places, the first is the large one and every row is full", !short.length, short.map((n) => n + ": " + hung(n)).join("; "));
  const pictured = Object.keys(JSON.parse(SOURCE.split("var PICTURES = ")[1].split(";")[0])).flatMap((k) => k === "cpl-pathways" ? FEATURED.map((f) => k + "_" + f[0]) : k).sort(), onFile = fs.readdirSync("cobi_front").filter((f) => f.startsWith("wall_")).map((f) => f.slice(5, -5)).sort();
  check("I the picture of every view that has one is on file, CPL Pathways' one for each program it features, and no picture is left over", same(pictured, onFile) && p.$$(".cfr-hang figure").every((n) => p.$("img", n)) && p.$$(".cfr-hang img").every((n) => fs.existsSync(n.getAttribute("src"))), pictured + " / " + onFile);
  check("I ⭐ every place's name and its line stand above its picture, and are read before it", p.$$(".cfr-hang figure").length === 6 && p.$$(".cfr-hang figure").every(namedFirst));
  const table = (name) => new Function("return " + SOURCE.split("var " + name + " = ")[1].split("\n  };")[0] + "}")(), said = Object.assign(table("LINES"), table("CAPTIONS"));
  const silent = items(p).filter((v) => !said[v.key] && v.key !== "made-up-view").map((v) => v.key), asked = Object.keys(said).filter((k) => /^(who|what|which|how|when|where|why|look|take|see|find)\b|[.?!]$/i.test(said[k]));
  check("I every view has its line, a noun phrase, and the wall shows it", items(p).length > 40 && !silent.length && !asked.length && same(p.$$(".cfr-hang figcaption > span").map(words), wall(p).map((k) => said[k])), silent + " / " + asked);
  }
  const drawn = p.$$(".cfr,.cfr-bar,.cfr-nav,.cfr-lead,.cfr-week,.cfr-how,.cfr-shelf,.cfr-range").map((n) => n.outerHTML).join(" ");
  check("G ⭐ no internal name is on the page", !/\bSky\b|COBIx/.test(drawn));
  check("G every control on it is a word", p.$$(".cfr button,.cfr a,.cfr-bar button,.cfr-bar a,.cfr-nav button,.cfr-nav a,.cfr-lead button,.cfr-lead a,.cfr-week button,.cfr-how button").every((n) => /[A-Za-z0-9]/.test(n.textContent + (n.getAttribute("aria-label") || "")) || n.getAttribute("aria-hidden") === "true"));
  p.close();

  // ── I again: the choice saved on the Admin tab's Front page card ──
  {
  const pick = (views) => row("tab", "front-page", { orgs: views });
  const c = await open({ nav: [pick(["fact-sheet", "skyview", "gone-from-the-menu", "military-partnerships", "fact-sheet", "cpl-pathways"])] });
  check("I ⭐ a saved choice is the wall: its order, what it leaves out and what it brings", same(wall(c), ["fact-sheet", "skyview", "military-partnerships", "cpl-pathways"]) && same(hangs(c), ["wide", "third", "third", "third"]) && c.$('.cfr-hang img[src="cobi_front/wall_skyview.webp"]'), wall(c) + " " + hangs(c));
  check("I a view with no picture hangs as a plate with its name, and has its name and line above it too", words(c.$(".cfr-hang .cfr-plate b")) === "Military Partnerships" && c.$$(".cfr-hang .cfr-plate").length === 1 && !c.$(".cfr-hang .cfr-plate > img") && c.$$(".cfr-hang figure").every(namedFirst));
  check("I the choice is no item of the menu", !items(c).some((v) => /front/i.test(v.key + v.name)) && !agree(c).length, agree(c).join("; "));
  c.close();

  const n = await open({ nav: ADMIN.concat(pick(["governance", "budget", "raci", "sierra"])) });
  check("I ⭐ signed out, a saved view that is now for the team, or off the menu, is skipped, and the first one left is the large one", same(wall(n), ["sierra"]) && same(hangs(n), ["wide"]), wall(n));
  n.w.localStorage.setItem("cpl_team_pass", "made-up"); n.w.dispatchEvent(new n.w.CustomEvent("cpl-team-pass-unlocked")); await wait(30);
  check("I ⭐ signed in with the phrase, the view it opens hangs in its place, and the one that needs a link still does not", same(wall(n), ["budget", "sierra"]), wall(n));
  n.close();

  let answer = null;
  const late = { before(w) { const real = w.fetch; w.fetch = (u) => /\/cobi_nav\?/.test(String(u)) ? new Promise((ok) => { answer = (list) => ok({ ok: true, status: 200, json: () => Promise.resolve(list) }); }) : real(u); } };
  const seen = (q) => !q.$(".cfr-hang").classList.contains("cfr-unseen"), h = await open(late);
  check("I ⭐ until the saved choice arrives the wall keeps its room, unseen", !seen(h) && wall(h).length === 6 && /\.cfr-unseen\{visibility:hidden\}/.test(SOURCE));
  answer([pick(["sierra", "commons"])]); await wait(20);
  check("I ⭐ then it is seen, and shows the choice", seen(h) && same(wall(h), ["sierra", "commons"]), wall(h));
  h.close();
  const o = await open(late); await wait(1600);
  check("I ⭐ with no answer in a second and a half, the default is seen", seen(o) && same(wall(o), Array.from(o.F.wall.views)), wall(o));
  answer([pick(["commons"])]); await wait(20);
  check("I and a later answer still changes it", same(wall(o), ["commons"]), wall(o));
  o.close();

  /* the card and the wall together, on one page: what the card shows is what is sent, and what then hangs */
  const live = [row("tab", "commons", { audience: "signed_in", label: "College Collections" }), row("tab", "first-light", { audience: "magic_link" }), row("tab", "team-phrases", { audience: "magic_link" })];
  const sent = [], e = await open({ nav: live, before(w) {
    const real = w.fetch, json = (b) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(b) });
    w.sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: JWT }));
    w.fetch = (u, init) => /cobi_rls_gates/.test(u) ? json([{ tbl: "cobi_nav", rls_enabled: true, select_gate: "true", policy_count: 4 }]) : init && init.method === "POST" && /\/cobi_nav$/.test(u) ? (sent.push(JSON.parse(init.body)), json(JSON.parse(init.body))) : real(u);
  } });
  e.$("#tab-admin").innerHTML = '<div id="admin-root"></div>';
  ["cobi_admin_surface.js", "admin.js"].forEach((f) => e.w.eval(read(f)));
  e.w.CPL_ADMIN_TAB.activate(); await wait(30);
  const card = () => e.$$('.adm-front [data-front="hide"]').map((b) => b.getAttribute("data-key")), press = (act, key) => e.$('.adm-front [data-front="' + act + '"]' + (key ? '[data-key="' + key + '"]' : "")).click();
  const offered = () => e.$$('.adm-front [data-front="show"]').map((b) => b.getAttribute("data-key")), told = (key) => words(e.$('.adm-front [data-key="' + key + '"]').closest("li"));
  check("I ⭐ the Admin tab's card opens on what hangs now", same(card(), wall(e)) && wall(e).length === 6, card() + " / " + wall(e));
  check("I ⭐ the card and the wall both use the name saved for a view in the menu", words(e.$('.cfr-hang figcaption a[href="#commons"]')) === "College Collections" && /^College Collections ?Team/.test(told("commons")), told("commons"));
  press("hide", "commons"); press("more"); press("show", "skyview"); for (let i = 0; i < 5; i++) press("up", "skyview");
  check("I nothing changes for anyone before Save", !sent.length && !wall(e).includes("skyview"));
  const want = card(); press("save"); await wait(30);
  check("I ⭐ Save sends the card's list, and it hangs at once", sent.length === 1 && same(sent[0][0].orgs, want) && want[0] === "skyview" && same(wall(e), want), JSON.stringify(sent) + " / " + wall(e));
  check("I ⭐ College Collections, hidden and saved, is offered again, marked Team; a view that needs a sign-in link never is", !card().includes("commons") && offered().includes("commons") && /^College Collections ?Team ?Show$/.test(told("commons")) && !offered().includes("first-light") && !offered().includes("team-phrases"), offered().join());
  press("show", "commons"); press("save"); await wait(30);
  check("I ⭐ and once shown and saved it hangs again", sent.length === 2 && same(wall(e), want.concat("commons")), wall(e));
  check("I no page error with the two together", !e.errors.length, e.errors.join(" "));
  e.close();
  }

  // ── B again: an arrangement from Admin, signed out, then signed in, then a site ──
  const a = await open({ nav: ADMIN });
  await wait(30); bad = agree(a);
  const names = (g) => (newMenu(a)[g] || []).map((v) => v.name);
  check("B ⭐ an arrangement from Admin is the menu: its names, groups and order", !bad.length && same(a.$$(".cfr-menu .cfr-w").map(words).slice(0, 5), ["Today", "Funding", "Plans & Measures", "Field Notes", "Strategy"]) && same(names("Field Notes"), ["Vision for 2030", "CPL News"]), bad.join("; ") + " " + a.$$(".cfr-menu .cfr-w").map(words).join(", "));
  const has = (key) => a.F.menu().groups.some((g) => g.items.some((v) => v.key === key));
  check("B a view Admin hid is off the new menu", !has("raci"));
  check("B ⭐ signed out, a view kept for people who are signed in is off the menu", !has("budget") && !has("governance"));
  a.w.localStorage.setItem("cpl_team_pass", "made-up"); a.w.dispatchEvent(new a.w.CustomEvent("cpl-team-pass-unlocked")); await wait(30);
  check("B ⭐ signed in, it is there, and the account says so", has("budget") && !has("governance") && !agree(a).length && words(a.$(".cfr-me")) !== "Sign in", words(a.$(".cfr-me")));
  a.$('.cfr-bar [data-cfr-open="site"]').click();
  const gr = a.$$("#cfr-panel-site li").find((li) => a.$('[data-cfr-site="gr"]', li));
  check("B the Sites panel names each site and what it holds, by the filter's own rule", gr && /^Government Relations ?GR Priorities and TMC Builder$|^Government Relations ?TMC Builder and GR Priorities$/.test(words(gr)), words(gr));
  a.$('[data-cfr-site="gr"]').click(); await wait(30);
  check("B ⭐ a site's own filter holds on the new menu", a.w.CPL_ORGS.current().id === "gr" && words(a.$(".cfr-site")) === "Government Relations" && has("gr-priorities") && has("tmc-builder") && !has("vision-2030") && !agree(a).length, JSON.stringify(a.F.menu().groups.map((g) => g.items.map((v) => v.key))));
  check("I ⭐ a site's wall shows only what that site opens, and the next place takes the large window", same(wall(a), ["credential-catalog", "fact-sheet", "public-library", "sierra"]) && same(hangs(a), ["wide", "third", "third", "third"]), wall(a) + " " + hangs(a));
  a.$(".cfr-mark").click(); await wait(5);
  check("B on a site the logo goes to its own first view", a.w.CPL_TABS.current() === "gr-priorities", a.w.CPL_TABS.current());
  check("the arrangement draws with no error", !a.errors.length, a.errors.join(" | "));
  a.close();
  const kept = await open({ nav: [row("tab", "cpl-pathways", { audience: "magic_link" }), row("tab", "fact-sheet", { hidden: true })] });
  check("I ⭐ a view this person cannot open never hangs, nor one Admin took off the menu", same(wall(kept), ["commons", "credential-catalog", "public-library", "sierra"]), wall(kept).join(", "));
  kept.close();

  // ── D and E again: figures that are missing, and no week ──
  const thin = JSON.parse(JSON.stringify(DATA)); delete thin.kpis.transcripted_units; thin.kpis.statewide_exhibits.value = ""; thin.kpis.veteran_sprint = "TBA"; thin.workplan_goals = thin.workplan_goals.slice(0, 1);
  const s = await open({ data: thin, files: { "kb/status/front_week.json": Object.assign({}, WEEK, { since: null, moved: 0 }), "kpi_history.json": HISTORY.map((r) => { const q = Object.assign({}, r); delete q.transcribed_units; return q; }) } });
  const two = s.$$(".cfr-fig").map(lines);
  check("D ⭐ a figure the page does not have is left out, never zero", two.length === 2 && !/transcribed/i.test(two.join(" ")) && !s.$$(".cfr-table tbody th").some((t) => /transcribed|Statewide|Veteran/.test(t.textContent)) && !/statewide exhibits|Veteran Star colleges/.test(s.$(".cfr-also").textContent) && s.$$(".cfr-figs > div").length === 3, JSON.stringify(two) + words(s.$(".cfr-also")));
  check("D with a goal missing, that figure stands alone and nothing offers a year", two[1] === "300,000 units of credit applied, by college | Units of credit applied | 4.6 per student" && !s.$("[data-cfr-ahead]"), two[1]);
  check("E with no day a week back the block stays out", !s.$(".cfr-week") && !s.errors.length, s.errors.join(" | "));
  s.close();
  const none = await open({ files: { "kb/status/front_week.json": null, "kpi_history.json": null, "cobi_front/ridges.json": null } });
  check("with no history, no week and no skylines the figures still stand", none.F.on && !none.F.failed && none.$$(".cfr-fig").length === 3 && none.$(".cfr-range").hidden && none.$(".cfr-how").hidden && !none.$(".cfr-week") && !none.$(".cfr-figs").children.length && none.$$(".cfr-table thead th").length === 2 && !none.errors.length, none.errors.join(" | "));
  none.close();

  // ── G. the files ──
  check("G both pages are alike (Rule 4)", PAGE === read("CPL_Dashboard.html"));
  check("G the script loads in the head, after the theme and before anything paints", PAGE.indexOf('<script src="cobi_front.js"></script>') > PAGE.indexOf('src="cpl_theme.js"') && PAGE.indexOf('src="cobi_front.js"') < PAGE.indexOf("</head>") && PAGE.split('src="cobi_front.js"').length === 2);
  check("G the letter mark is the page's icon", /<link rel="icon" type="image\/svg\+xml" href="cobi_front\/cobi_tile\.svg">/.test(PAGE) && fs.existsSync("cobi_front/cobi_tile.svg"));
  check("G the script is on the published list", /^publish cobi_front\.js$/m.test(read(".github/pages_allowlist.txt")));
  const blocks = [/:root\s*\{/, /@media \(prefers-color-scheme: dark\)/, /:root\[data-theme="dark"\]/].map((r) => PAGE.search(r));
  const tokens = [...new Set([...SOURCE.matchAll(/var\((--[a-z0-9-]+)/g), ...SOURCE.matchAll(/"(--front-[a-z0-9-]+)"/g)].map((m) => m[1]))].filter((t) => !/^--cfr-|^--sierra-bar-w$|^--link-text$|-$/.test(t)), undefinedTokens = tokens.filter((t) => !new RegExp("^\\s*(?:[^/]*;\\s*)?" + t + "\\s*:", "m").test(PAGE));
  check("G ⭐ every color is a token the page defines, and no raw color is written here", blocks.every((b) => b > 0) && tokens.length > 20 && !undefinedTokens.length && !/#[0-9a-f]{3,8}\b/i.test(css) && !/\brgba?\((?!0 0 0\/)/.test(css), undefinedTokens.join(", "));
  const blue = css.replace(/var\(--link-text,var\(--cobalt\)\)/g, "LINK"), alone = blue.match(/[\w-]+:[^;{}]*var\(--cobalt\)/g) || [];
  check("G ⭐ no word is given var(--cobalt) alone: a word is --link-text, white in the dark and that same blue in the light; a line keeps --cobalt", same(alone, ["stroke:var(--cobalt)", "outline:3px solid var(--cobalt)"]) && /\.cfr-w\{[^}]*;color:LINK;/.test(blue) && blue.split("color:LINK").length === 7, alone.join(" | ") + " " + blue.split("color:LINK").length);
  check("G no word is set in capitals, and none is underlined at rest", !/text-transform/.test(css) && /\.cfr-w\{[^}]*text-decoration:none/.test(css));
  check("G it stands still for a reader who asked for less motion", /@media\(prefers-reduced-motion:reduce\)\{[^}]*transition:none!important/.test(css));

  await (async () => {
    // ── a view with a header of its own: COBI's leaves the page, and the view's back path begins where the visit did ──
    const go = async (p, hash) => { p.w.location.hash = hash; await wait(30); if (p.w.CPL_TABS && p.w.CPL_TABS.activate) p.w.CPL_TABS.activate(hash.slice(1).split("/")[0]); await wait(40); };
    const bare = (p) => p.d.documentElement.hasAttribute("data-cfr-bare"), from = (u) => (w) => Object.defineProperty(w.document, "referrer", { value: u, configurable: true });
    const direct = await open({ at: "#cpl-pathways" }), begun = (p) => p.F.begun().map((x) => x.join(" ")).join(" / ");
    check("B2 CPL Pathways opens with COBI's header off the page", bare(direct) && /html\.cfr-on\[data-cfr-bare\] \.header\{display:none\}/.test(direct.$("#cobi-front-css").textContent));
    check("B2 opened by its own link, the way there begins with COBI alone", begun(direct) === "COBI #dashboard", begun(direct));
    await go(direct, "#dashboard");
    check("B2 COBI's header is back on its own page", !bare(direct));
    await go(direct, "#college-briefing/actions"); await go(direct, "#cpl-pathways");
    check("B2 reached from another view, that view stands after COBI, at the place the reader left", bare(direct) && /^COBI #dashboard \/ \S.* #college-briefing\/actions$/.test(begun(direct)), begun(direct));
    const lib = await open({ at: "#cpl-pathways", before: from("https://example.org/library/adult-ed/") }), own = await open({ at: "#cpl-pathways", before: from("https://example.org/index.html") }), out = await open({ at: "#cpl-pathways", before: from("https://elsewhere.org/library/adopt/") });
    check("B2 a link from the site's library leads back to the library; COBI's own page and another site add nothing", begun(lib) === "COBI #dashboard / CPL Library https://example.org/library/" && begun(own) === "COBI #dashboard" && begun(out) === "COBI #dashboard", [begun(lib), begun(own), begun(out)].join(" · "));
  })();

  await (async () => {
    // ── College Collections: a band with no way back on it. COBI keeps one row over that band, and the rest of its header leaves ──
    const go = async (p, hash) => { p.w.location.hash = hash; await wait(90); }, shown = (p, q) => { const n = p.$(q); return !!n && p.w.getComputedStyle(n).display !== "none"; };
    const PARTS = [".cfr-sky", ".cfr-bar", ".cfr-menu", ".cfr-shelf", ".cfr-lead", ".cfr-range"], row = (p) => shown(p, ".header") && shown(p, ".cfr-over") && !PARTS.some((q) => shown(p, q));
    const full = (p) => shown(p, ".header") && !shown(p, ".cfr-over") && [".cfr-sky", ".cfr-bar", ".cfr-menu", ".cfr-range"].every((q) => shown(p, q));
    const way = (p) => p.$$(".cfr-over nav li").map((n) => words(n) + (p.$("a", n) ? " " + p.$("a", n).getAttribute("href") : "")).join(" / "), ALONE = "COBI #dashboard / College Collections";
    const ADDRESSES = ["#commons", "#commons/lists/slos", "#commons/bar/colleges", "#collect/colleges", "#commons/details/decisions", "#cr-reference"], opened = [];
    let p = null;
    for (const at of ADDRESSES) { if (p) p.close(); p = await open({ at }); opened.push(at + (row(p) && way(p) === ALONE ? "" : " reads " + p.d.documentElement.getAttribute("data-cfr-bare") + ", " + way(p))); }
    check("B3 ⭐ every address of College Collections opens with one row in place of COBI's header", opened.join() === ADDRESSES.join(), opened.join(" · "));
    const early = ["#commons", "#collect/colleges", "#exhibits"].map((at) => {
      const q = new JSDOM('<html><head></head><body><div class="header"></div></body></html>', { url: "https://example.org/index.html" + at, runScripts: "outside-only" });
      q.window.fetch = () => new Promise(() => {}); q.window.eval(SOURCE);
      const v = q.window.document.documentElement.getAttribute("data-cfr-bare"); q.window.close(); return String(v);
    });
    check("B3 COBI's header is gone before anything paints, and only there", early.join() === "row,row,null", early.join());

    const links = p.$('.cfr-over [data-cfr-open="links"]'), me = p.$(".cfr-over .cfr-me");
    check("B3 the row holds Resource Links and the account, in the words of COBI's header", words(links) === "Resource Links" && !!words(me) && words(me) === words(p.$(".cfr-bar .cfr-me")), words(p.$(".cfr-over")));
    links.click(); await wait(5);
    const wide = shown(p, "#cfr-panel-links") && !p.$("#cfr-panel-links").hidden && links.getAttribute("aria-expanded") === "true";
    press(p, "Escape", p.d.body);
    check("B3 Resource Links opens over the view, and Escape hands the keyboard back to the word", wide && p.$("#cfr-panel-links").hidden && p.d.activeElement === links, words(p.$("#cfr-panel-links")));
    me.click(); await wait(5);
    check("B3 the account opens from the row, with the sign-in inside it", !p.$("#cfr-panel-me").hidden && !!p.$("#cfr-panel-me .cobi-ident-btn"), words(p.$("#cfr-panel-me")));

    await go(p, "#exhibits");
    check("B3 ⭐ COBI's header is whole again on leaving, and nothing is left open", full(p) && p.$("#cfr-panel-me").hidden && !p.d.documentElement.classList.contains("cfr-up"), p.d.documentElement.outerHTML.slice(0, 160));
    await go(p, "#dashboard");
    check("B3 and on COBI's own page", full(p));

    await go(p, "#college-briefing"); p.w.history.pushState(null, "", "#college-briefing/actions"); await go(p, "#commons/lists/slos");
    const from = way(p);
    check("B3 ⭐ the way back names the view the visit began in, at the place the reader left", row(p) && /^COBI #dashboard \/ \S.* #college-briefing\/actions \/ College Collections$/.test(from), from);
    p.w.history.pushState(null, "", "#commons/lists/courses"); p.w.dispatchEvent(new p.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } })); await wait(5);
    check("B3 another list of College Collections leaves the way back as it is", way(p) === from, way(p));
    await go(p, "#cpl-pathways");
    const there = p.F.begun().map((x) => x.join(" ")).join(" / ");
    check("B3 from there to CPL Pathways, the way back is College Collections, at its open list", /^COBI #dashboard \/ \S.* #commons\/lists\/courses$/.test(there), there);
    await go(p, "#commons/lists/courses");
    check("B3 ⭐ and back again, the way names where that visit began, never the two views in turn", way(p) === from, way(p));

    const back = p.$(".cfr-over nav a"); back.focus(); back.click(); await wait(90);
    check("B3 a press on COBI opens its page, and the keyboard goes to the page", p.w.location.hash === "#dashboard" && full(p) && p.d.activeElement === p.$("main.cpl-main"), p.w.location.hash + " " + p.d.activeElement.className);
    const search = shown(p, ".cfr-dock [data-cfr-search]"); await go(p, "#commons");
    check("B3 a phone's Search leaves the foot of the window with the search box; Account stays", search && !shown(p, ".cfr-dock [data-cfr-search]") && shown(p, '.cfr-dock [data-cfr-open="me"]'));
    check("B3 a phone's panels show their Close: the rule that shows it stands after the one that hides it and weighs as much", css.indexOf(".cfr-panel .cfr-close{display:block") > css.indexOf(":is(.cfr-close,.cfr-panel .cfr-site") && css.indexOf(":is(.cfr-close,.cfr-panel .cfr-site") > 0);
    check("B3 the page draws with no error", !p.errors.length && !p.F.failed, p.errors.join(" | ")); p.close();

    /* a failure once the row stands: nothing of it stays, its height on the page included */
    const tall = (w) => { w.Element.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, right: 1440, bottom: 48, width: 1440, height: this.classList.contains("cfr-over") ? 48 : 0 }; }; };
    const plain = await open({ at: "#commons", without: ["cobi_front.js"], before: tall }), READY = 'root.classList.add("cfr-ready");';
    const broken = await open({ at: "#commons", before: tall, source: SOURCE.replace(READY, 'throw new Error("made up, at " + root.style.getPropertyValue("--cfr-row"));') });
    const rest = firstDifference(whole(plain), whole(broken));
    check("B3 ⭐ a failure there puts the whole old front back, to the letter", SOURCE.split(READY).length === 2 && broken.F.on === false && /made up, at 48/.test(String(broken.F.failed)) && !rest, String(broken.F.failed) + " " + rest);
    plain.close(); broken.close();
  })();

  await headline();
  await looks();
  await card();

  let failedCount = 0;
  results.forEach(([name, ok, why]) => { if (!ok) failedCount++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || !why ? "" : "\n       " + String(why).slice(0, 900))); });
  console.log(results.length - failedCount + "/" + results.length + " passed");
  process.exit(failedCount ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL " + r[0])); console.error(e); process.exit(1); });
