// MAP Team Queue (map_team_queue.js) — jsdom test. SkyDesk (Session 131), 2026-08-09.
//
// Guards the properties that make this page worth having rather than harmful:
//  (a) Rule 4 + nav / pane / lazy-boot present in BOTH HTMLs;
//  (b) TEAM-GATED — internal working material must not render logged out;
//  (c) THE ENGINE. buildQueue() is pure (sources + `now` in, ranked items out),
//      so the ranking is tested against fixed dates with no network and no clock;
//  (d) ⭐ A FAILED READ IS NOT AN EMPTY QUEUE. This is the property the whole
//      page turns on. If a source does not load, its item must render "unknown"
//      and float to the TOP — never count 0, which would report the queue clear
//      using data it could not fetch. Same failure family as "not in this
//      dataset" being read as zero, and as the STUDENT GRAIN LEAKED false
//      positive that a PostgREST timeout produced (see
//      docs/kb-notes/methodology-a-guard-that-fails-on-truth-gets-muted.md);
//  (e) a CLEARED item stays visible rather than vanishing, so "nothing waiting"
//      and "nothing measured" never look the same;
//  (f) a person waiting outranks a bigger, older number — Sam's ordering rule;
//  (g) the contacts three-way split, which is the finding this tab was built on:
//      proposal-ready / looked-up-and-empty / NEVER LOOKED UP are three
//      different actions and must not collapse into one "unroutable" count;
//  (h) XSS — college names and register text are escaped (they reach here from
//      Supabase and from committed JSON);
//  (j) Sam, Open Asks Sheet 77 card 3: the program record items for the colleges
//      to correct — counted per college, aged by the oldest record load, a failed
//      read unknown, each college a closed line that reads its own list when
//      opened, and every read paged past PostgREST's 1,000-row cap.
//
// Run from repo root: `npm test` (or `node tests/map_team_queue.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

// ── Part A — static invariants on the shipped HTML ──
const cpl = fs.readFileSync("CPL_Dashboard.html", "utf8");
const idx = fs.readFileSync("index.html", "utf8");
check("Rule 4: CPL_Dashboard.html === index.html", cpl === idx);
[["CPL_Dashboard.html", cpl], ["index.html", idx]].forEach(function (p) {
  check("nav button in " + p[0], /data-tab="map-queue"[^>]*>MAP Team Queue</.test(p[1]));
  check("pane #map-queue-root in " + p[0], /id="map-queue-root"/.test(p[1]));
  check("lazy boot loadScript in " + p[0],
    /loadScript\('map_team_queue\.js', 'CPL_MAP_QUEUE'/.test(p[1]));
});

// ── Part B — behaviour, loaded into jsdom ──
const SRC = fs.readFileSync("map_team_queue.js", "utf8");
function makeWin(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><body><div id="map-queue-root"></div></body></html>',
    { url: "https://example.org/" + (opts.hash || ""), runScripts: "dangerously" });
  const w = dom.window;
  if (opts.session) {
    const bag = () => { const o = {}; return { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }; };
    Object.defineProperty(w, "localStorage", { value: bag(), configurable: true });
    Object.defineProperty(w, "sessionStorage", { value: bag(), configurable: true });
  }
  if (opts.teamPass) w.localStorage.setItem("cpl_team_pass", opts.teamPass);
  w.fetch = function () { return new Promise(function () {}); };
  // The keeper (cpl_session.js) first, as the page loads it: arrival() and viewAddress() live there.
  if (opts.session) w.eval(fs.readFileSync("cpl_session.js", "utf8"));
  // Shared phrase helper first — production ships both, and the locked state
  // renders its banner (with a working input) rather than the bare fallback.
  const tp = w.document.createElement("script");
  tp.textContent = fs.readFileSync("team_phrase.js", "utf8");
  w.document.body.appendChild(tp);
  const el = w.document.createElement("script");
  el.textContent = SRC;
  w.document.body.appendChild(el);
  return w;
}
const NOW = "2026-08-09T12:00:00Z";

// ── Fixtures: the real shapes, with the real 2026-08-09 measurements ──
const REGISTER = {
  _as_of: "2026-08-07",
  decision_rights: [{ id: "DR-01" }, { id: "DR-02" }],
  cadences: [
    { id: "CA-01", loop: "Daily dashboard rebuild", owner: "Automation (GitHub Actions)", live: null },
    { id: "CA-03", loop: "College contact-refresh nudge", owner: null, live: "nudge" }
  ]
};
const OWNERS = { "DR-01": { owner: "Sam" }, "DR-02": { owner: "Natalie" }, "CA-03": { owner: "Natalie" } };
const GAPS = [
  // MAP holds a contact — not in any queue.
  { college: "Chaffey College", primary_contact_email: "a@b.edu", synced_at: "2026-08-05T00:00:00Z" },
  // Blank + we have a proposal.
  { college: "Gavilan College", primary_contact_email: null, synced_at: "2026-08-05T00:00:00Z" },
  { college: "Foothill College", primary_contact_email: "", synced_at: "2026-08-05T00:00:00Z" },
  // Blank + looked up + nothing usable.
  { college: "Mission College", primary_contact_email: null, synced_at: "2026-08-05T00:00:00Z" },
  // Blank + NEVER looked up (absent from FALLBACK_CONTACTS entirely).
  { college: "Palomar College", primary_contact_email: null, synced_at: "2026-08-05T00:00:00Z" },
  { college: "Yuba College", primary_contact_email: null, synced_at: "2026-08-05T00:00:00Z" }
];
const FALLBACK = {
  "Gavilan College": { via: "curator", contacts: [{ name: "J", email: "j@gavilan.edu" }] },
  "Foothill College": { via: "website", contacts: [{ name: "K", email: "k@foothill.edu" }] },
  "Mission College": { via: "website", contacts: [{ name: "L", email: "" }] },
  // A college MAP already covers — present here, but must NOT count as waiting.
  "Chaffey College": { via: "website", contacts: [{ name: "M", email: "m@chaffey.edu" }] }
};
const FEEDBACK = [
  { created_at: "2026-07-02T00:00:00Z", status: "new", page: "sierra", rating: "down" },
  { created_at: "2026-07-17T00:00:00Z", status: "new", page: "sierra", rating: "up" },
  { created_at: "2026-08-06T00:00:00Z", status: "addressed", page: "sierra", rating: "down" },
  // CI rows — excluded by BOTH markers.
  { created_at: "2026-08-09T00:00:00Z", status: "ci", page: "smoke", rating: "down" },
  { created_at: "2026-07-01T00:00:00Z", status: "new", page: "smoke", rating: "down" }
];
const COLLEGE_ITEMS = [
  { college: "Cerritos College", loaded_at: "2026-10-09T18:00:00Z" },
  { college: "Cerritos College", loaded_at: "2026-10-09T18:00:00Z" },
  { college: "Norco College", loaded_at: "2026-10-11T02:00:00Z" },
  { college: "Cerritos College", loaded_at: "2026-10-09T18:00:00Z" }
];
const FULL = {
  review: { written_at: "2026-11-22T06:00:00Z", colleges: [], held: [{ raw: "A valid exhibit", credit_recs: [["X 1", "3 hours"]] }] },
  collegeItems: COLLEGE_ITEMS,
  gaps: GAPS, fallback: FALLBACK, feedback: FEEDBACK, owners: OWNERS, register: REGISTER,
  nudges: [], loads: [{ table_name: "map_student_credit", loaded_at: "2026-08-08T00:00:00Z" }],
  tracked: { items: [{ id: "t1", title: "Ask Malone for the view name", detail: "d",
                       since: "2026-08-07", last_confirmed: "2026-06-01", owner: "Sam",
                       waiting_on: "Malone", where: null }] }
};

function byId(items) {
  const m = {};
  items.forEach(function (i) { m[i.id] = i; });
  return m;
}

// (g) the contacts three-way split
(function () {
  const q = makeWin().CPL_MAP_QUEUE._buildQueue(FULL, NOW);
  const m = byId(q);
  check("contacts: 2 proposals ready (blank in MAP AND we have an email)", m["contacts-proposed"].count === 2);
  check("contacts: proposals do NOT include colleges MAP already covers",
    m["contacts-proposed"].names.indexOf("Chaffey College") === -1);
  check("contacts: 1 looked up and empty", m["contacts-empty"].count === 1
    && m["contacts-empty"].names[0] === "Mission College");
  check("contacts: 2 never looked up ⭐ the finding this tab was built on",
    m["contacts-never-looked"].count === 2
    && m["contacts-never-looked"].names.sort().join(",") === "Palomar College,Yuba College");
  check("contacts: the three states are separate items, not one 'unroutable' number",
    m["contacts-proposed"] && m["contacts-empty"] && m["contacts-never-looked"]);

  // Session 132 — the fourth state. A "search" row was looked up but its page was
  // never opened, so its action ("open the page and apply the rules") is neither
  // of the other three. It must not be counted as a proposal waiting on the MAP
  // team: that would tell them a decision is ready when the check hasn't happened.
  const S = {
    gaps: GAPS.concat([
      { college: "Citrus College", primary_contact_email: null, synced_at: "2026-08-05T00:00:00Z" },
      { college: "Saddleback College", primary_contact_email: null, synced_at: "2026-08-05T00:00:00Z" }
    ]),
    fallback: Object.assign({}, FALLBACK, {
      "Citrus College": { via: "search", contacts: [{ name: null, email: "counseling@citrus.edu" }] },
      // A search row with NO usable address is still a search row: same action.
      "Saddleback College": { via: "search", contacts: [] }
    }),
    feedback: FEEDBACK, owners: OWNERS, register: REGISTER, nudges: [],
    loads: FULL.loads, tracked: FULL.tracked
  };
  const ms = byId(makeWin().CPL_MAP_QUEUE._buildQueue(S, NOW));
  check("contacts: search-sourced candidates are their own bucket",
    ms["contacts-search-only"].count === 2);
  check("contacts: a search candidate is NOT counted as a proposal for the MAP team",
    ms["contacts-proposed"].names.indexOf("Citrus College") === -1);
  check("contacts: a search candidate with no address is NOT counted as looked-up-and-empty",
    ms["contacts-empty"].names.indexOf("Saddleback College") === -1);
  // POSITIVE CONTROL — the new branch must not have absorbed the other buckets.
  check("…and the original three buckets still count what they did before",
    ms["contacts-proposed"].count === 2 && ms["contacts-empty"].count === 1
    && ms["contacts-never-looked"].count === 2);
  check("contacts: a search candidate has someone waiting on it",
    ms["contacts-search-only"].personWaiting === true);
  check("contacts: age measured from the MAP sync (2026-08-05 → 4 days)",
    m["contacts-proposed"].ageDays === 4);
})();

// (c) the other measured items
(function () {
  const m = byId(makeWin().CPL_MAP_QUEUE._buildQueue(FULL, NOW));
  check("feedback: counts 2 open real rows, CI excluded by both markers", m.feedback.count === 2);
  check("feedback: age is the OLDEST open row (2026-07-02 → 38 days)", m.feedback.ageDays === 38);
  check("governance: 0 unowned — CA-01 owned in the file, the rest in the overlay",
    m["gov-owners"].count === 0 && m["gov-owners"].state === "clear");
  check("cadence: CA-03 decided but never run (map_college_nudges empty)",
    m["cadence-nudge"].count === 1 && /contact-refresh/.test(m["cadence-nudge"].names[0]));
  check("data age: 1 day since the last hand-run load, so not yet flagged",
    m["data-age"].count === 1 && m["data-age"].state === "clear");
  check("tracked lane: separated from measured", m["tracked-t1"].lane === "tracked");
  check("tracked lane: staleness carried (last confirmed 2026-06-01 → 69 days)",
    m["tracked-t1"].confirmedDays === 69);
})();

// (d) ⭐ a failed read is UNKNOWN, never zero — and it outranks everything
(function () {
  const API = makeWin().CPL_MAP_QUEUE;
  const q = API._buildQueue({ gaps: null, feedback: null, owners: null, register: null,
                              nudges: null, loads: null, fallback: null, tracked: null }, NOW);
  check("null sources: every item is 'unknown'", q.length > 0 && q.every(function (i) { return i.state === "unknown"; }));
  check("null sources: NOT reported as zero", q.every(function (i) { return i.count !== 0; }));
  check("null sources: nothing claims to be clear", !q.some(function (i) { return i.state === "clear"; }));

  // Partial failure is the realistic case: one source 500s, the rest are fine.
  const partial = API._buildQueue(Object.assign({}, FULL, { feedback: null }), NOW);
  const pm = byId(partial);
  check("partial failure: the failed source is unknown", pm.feedback.state === "unknown");
  check("partial failure: the healthy sources still measure", pm["contacts-proposed"].count === 2);
  check("partial failure: the unknown sorts ABOVE everything else",
    partial[0].state === "unknown");
  // POSITIVE CONTROL — with all sources healthy nothing is unknown, so the
  // checks above are detecting failure rather than always firing.
  check("positive control: a fully-loaded queue has no unknowns",
    !API._buildQueue(FULL, NOW).some(function (i) { return i.state === "unknown"; }));
})();

// (f) a person waiting outranks a bigger, older number
(function () {
  const API = makeWin().CPL_MAP_QUEUE;
  const q = API._buildQueue(FULL, NOW).filter(function (i) { return i.state === "waiting"; });
  const firstNonPerson = q.findIndex(function (i) { return !i.personWaiting; });
  const lastPerson = q.map(function (i) { return i.personWaiting; }).lastIndexOf(true);
  check("ranking: every person-waiting item sorts above every other open item",
    firstNonPerson === -1 || lastPerson < firstNonPerson);
  // …and within a rank, oldest first.
  const people = q.filter(function (i) { return i.personWaiting && i.ageDays != null; });
  const ages = people.map(function (i) { return i.ageDays; });
  check("ranking: within a rank, oldest first",
    ages.every(function (a, i) { return i === 0 || ages[i - 1] >= a; }));
})();

// (e) cleared items are kept, not removed
(function () {
  const API = makeWin().CPL_MAP_QUEUE;
  const q = API._buildQueue(FULL, NOW);
  check("cleared: a zero-count item is still present, marked clear",
    q.some(function (i) { return i.id === "gov-owners" && i.state === "clear"; }));
  check("cleared: it sorts below the open items",
    q.findIndex(function (i) { return i.state === "clear"; }) >
    q.findIndex(function (i) { return i.state === "waiting"; }));
})();

// (b) gating
(function () {
  const w = makeWin();                       // logged out
  const r = w.document.getElementById("map-queue-root");
  w.CPL_MAP_QUEUE.render(r);
  // Was: /Team sign-in required/ beside copy sending people to Team & RACI.
  // Four of this tab's tables gate the READ, so the locked state must carry a
  // working input rather than a instruction to go somewhere else.
  check("gate: logged out gets an unlock box", /data-tp-locked/.test(r.innerHTML));
  check("gate: …and it is a real input", !!r.querySelector('[data-tp-locked] input[type="password"]'));
  check("gate: logged out renders no queue items", !/mtq-item/.test(r.innerHTML));
  check("gate: logged out is not told the queue is clear", !/items waiting/.test(r.innerHTML));

  const w2 = makeWin({ teamPass: "p" });     // signed in
  const r2 = w2.document.getElementById("map-queue-root");
  w2.CPL_MAP_QUEUE._state.items = w2.CPL_MAP_QUEUE._buildQueue(FULL, NOW);
  w2.CPL_MAP_QUEUE.render(r2);
  check("signed in: the queue renders", /mtq-item/.test(r2.innerHTML));
  check("signed in: the measured/hand-tracked split is visible",
    /Measured/.test(r2.innerHTML) && /Hand-tracked/.test(r2.innerHTML));
  check("signed in: 'someone is waiting' badge appears on person items",
    /someone is waiting/.test(r2.innerHTML));
})();

// every view has an address (2026-11-04): #map-queue/clear shows the cleared items
(function () {
  const ask = (w) => { w.CPL_SESSION.stashReturnTab("map-queue"); return (JSON.parse(w.localStorage.getItem("cpl_sb_return_tab")) || {}).tab; };
  function open(hash) {
    const w = makeWin({ teamPass: "p", session: true, hash: hash });
    const API = w.CPL_MAP_QUEUE;
    API._state.items = API._buildQueue(Object.assign({}, FULL, { collegeItems: [] }), NOW);
    API._state.loadedSignedIn = true;
    API.activate();
    return w;
  }
  const box = (w) => w.document.querySelector("#map-queue-root [data-showclear]");
  const clearShown = (w) => w.document.querySelectorAll("#map-queue-root .mtq-item.clear").length > 0;
  const a = open("#map-queue/clear");
  check("address 1: #map-queue/clear opens with the cleared items shown", box(a) && box(a).checked && clearShown(a));
  check("address 2: the view reports map-queue/clear", ask(a) === "map-queue/clear");
  box(a).checked = false; box(a).dispatchEvent(new a.Event("change"));
  check("address 3: unticked, it reports the bare map-queue", ask(a) === "map-queue" && !clearShown(a));
  box(a).checked = true; box(a).dispatchEvent(new a.Event("change"));
  a.history.replaceState(null, "", "#map-queue");
  a.dispatchEvent(new a.CustomEvent("cpl-tab-activated", { detail: { tab: "map-queue" } }));
  check("address 4: an unlock's re-fire keeps the box as it was", box(a).checked && ask(a) === "map-queue/clear");
  const b = open("#map-queue");
  check("address 5: the bare #map-queue opens with cleared items hidden, as before", box(b) && !box(b).checked && !clearShown(b) && ask(b) === "map-queue");
  b.dispatchEvent(new b.CustomEvent("cpl-tab-activated", { detail: { tab: "raci" } }));
  b.history.replaceState(null, "", "#map-queue/clear");
  b.dispatchEvent(new b.CustomEvent("cpl-tab-activated", { detail: { tab: "map-queue" } }));
  check("address 6: a later visit on #map-queue/clear ticks it", box(b).checked && clearShown(b));
  const c = open("#map-queue/nonsense");
  check("address 7: an unknown word leaves the default", !box(c).checked);
  check("address 8: nothing about the view is stored",
    !Object.keys(c.localStorage).some((k) => !/^(cpl_sb_return_tab|cpl_team_pass)$/.test(k) && /clear|view|queue/i.test(k)));
  [a, b, c].forEach((w) => w.close());   // the keeper's refresh timer would keep node running
})();

// (h) XSS — names arrive from Supabase and committed JSON, both untrusted here
(function () {
  const API = makeWin({ teamPass: "p" }).CPL_MAP_QUEUE;
  const evil = '<img src=x onerror=alert(1)>';
  const q = API._buildQueue({
    gaps: [{ college: evil, primary_contact_email: null, synced_at: "2026-08-05T00:00:00Z" }],
    fallback: {}, feedback: [], owners: {}, register: REGISTER, nudges: [], loads: [],
    tracked: { items: [{ id: "x", title: evil, detail: evil, since: "2026-08-01",
                         last_confirmed: "2026-08-01", where: null }] }
  }, NOW);
  const html = q.map(API._itemHtml).join("");
  check("xss: college name is escaped", !/<img src=x/.test(html) && /&lt;img/.test(html));
  check("xss: hand-tracked title is escaped", (html.match(/&lt;img/g) || []).length >= 2);
})();

// (i) S368 UI pass — the shell's placeholder, the heading, the words a reader sees
(function () {
  const w = makeWin({ teamPass: "p" });
  const root = w.document.getElementById("map-queue-root");
  // The tab shell paints a dashed, centered loading box inline on the root; it stayed
  // under the painted queue and centered every heading and item.
  root.setAttribute("style", "border:1px dashed; text-align:center;");
  w.CPL_MAP_QUEUE._state.items = w.CPL_MAP_QUEUE._buildQueue(FULL, NOW);
  w.CPL_MAP_QUEUE.render(root);
  check("ui pass: the shell's loading placeholder comes off the root", !root.getAttribute("style"));
  const h2 = root.querySelector("h2");
  check("ui pass: the heading is words, no emoji", h2 && h2.textContent.trim() === "MAP Team Queue");
  check("ui pass: a Go to link is words, no arrow",
    root.querySelectorAll("[data-goto]").length > 0
    && Array.prototype.every.call(root.querySelectorAll("[data-goto]"), (a) => !/→/.test(a.textContent)));
  check("ui pass: American spelling in the rendered items (counseling, counselors)",
    !/counsell/i.test(SRC));
})();

// (j) program record items for the colleges (Sheet 77 card 3)
(function () {
  const API = makeWin({ teamPass: "p" }).CPL_MAP_QUEUE;
  const m = byId(API._buildQueue(FULL, "2026-10-13T12:00:00Z"));
  const it = m["program-records-college"];
  check("college items: counted as one item, every row", it && it.count === 4 && it.state === "waiting" && !it.personWaiting);
  check("college items: one entry a college, the most first",
    it && it.colleges.length === 2 && it.colleges[0].college === "Cerritos College" && it.colleges[0].n === 3 &&
    it.colleges[1].college === "Norco College" && it.colleges[1].n === 1);
  check("college items: aged by the oldest record load", it && it.ageDays === 3);
  check("college items: \u2b50 the item says where a college reads its own list, by that page's name today", it && / on its page in CPL Pathways\. /.test(it.detail) && !/My College/.test(SRC), it && it.detail);
  const failed = byId(API._buildQueue(Object.assign({}, FULL, { collegeItems: null }), NOW))["program-records-college"];
  check("college items: a failed read is unknown, never zero", failed && failed.state === "unknown" && failed.count !== 0);
  const none = byId(API._buildQueue(Object.assign({}, FULL, { collegeItems: [] }), NOW))["program-records-college"];
  check("college items: none left is clear and kept", none && none.state === "clear" && none.count === 0);
})();
(function () {
  const w = makeWin({ teamPass: "p" });
  const API = w.CPL_MAP_QUEUE, root = w.document.getElementById("map-queue-root");
  const asked = [];
  w.fetch = function (url, o) {
    asked.push({ url: url, range: o && o.headers && o.headers.Range, pass: o && o.headers && o.headers["x-team-pass"] });
    if (/college=eq\.Norco/.test(url)) return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve(null) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([
      { program_title: "Welding <b>", control_number: "02226", award: "A.S.", catalog_year: "2026-2027", checked: false, text: "The state's Program Course File lists WELD 101; the reader found it not in the text.", n: 1 },
      { program_title: "Welding <b>", control_number: "02226", award: "A.S.", catalog_year: "2026-2027", checked: false, text: "The catalog prints WELD 9 for this program; the state's Program Course File does not list it.", n: 2 },
      { program_title: "Machining", control_number: "03100", award: "C.A.", catalog_year: "2026-2027", checked: true, text: "MAP lists MACH 5 beside MACH 4.", n: 1 }]) });
  };
  API._state.items = API._buildQueue(FULL, NOW);
  API.render(root);
  const lines = root.querySelectorAll("details[data-mtq-college]");
  check("college items: each college is a closed line with its count",
    lines.length === 2 && !lines[0].open && lines[0].querySelector("summary").textContent === "Cerritos College (3)");
  check("college items: nothing is read before a line opens", asked.length === 0);
  lines[0].open = true; lines[0].dispatchEvent(new w.Event("toggle"));
  return new Promise((r) => setTimeout(r, 20)).then(function () {
    check("college items: opening reads that college's list, by name, in pages, with the phrase",
      asked.length === 1 && /program_record_college_items\?college=eq\.Cerritos%20College&/.test(asked[0].url) &&
      asked[0].range === "0-999" && asked[0].pass === "p", JSON.stringify(asked[0]));
    const box = lines[0].querySelector(".mtq-col-list");
    check("college items: the list groups by program and lists every item",
      box.querySelectorAll("h4").length === 2 && box.querySelectorAll("li").length === 3);
    check("college items: \u2b50 no heading says whether a person read the record, and the read never asks (Sam, 2026-12-30)",
      Array.from(box.querySelectorAll("h4")).every((h) => !/confirmed|checked/i.test(h.textContent)) && !/[=,]checked\b/.test(asked[0].url) &&
      box.querySelectorAll("h4")[1].textContent === "Machining (C.A., control number 03100, 2026-2027 catalog)", box.querySelectorAll("h4")[1].textContent + " " + asked[0].url);
    check("college items: a title is escaped", !box.querySelector("b") && /Welding <b>/.test(box.querySelectorAll("h4")[0].textContent));
    lines[0].open = false; lines[0].dispatchEvent(new w.Event("toggle"));
    lines[0].open = true; lines[0].dispatchEvent(new w.Event("toggle"));
    check("college items: a list read once is not read again", asked.length === 1);
    const go = Array.from(lines).map((l) => l.querySelector(".mtq-go a")), moved = [];
    check("college items: \u2b50 each line opens its college's page as its staff read it, and the list leaves the word in place",
      go.every(Boolean) && go[0].getAttribute("href") === "#cpl-pathways/college/Cerritos%20College/mine" && go[1].getAttribute("href") === "#cpl-pathways/college/Norco%20College/mine" &&
      go[0].textContent === "Open the college\u2019s page" && go[0].getAttribute("aria-label") === "Open the college\u2019s page, Cerritos College", go.map((a) => a && a.outerHTML));
    w.CPL_TABS = { navigate: function (t, v) { moved.push(t + "/" + v); } };
    go[0].click();
    check("college items: \u2b50 and the press goes there", moved.join() === "cpl-pathways/college/Cerritos%20College/mine", moved);
    lines[1].open = true; lines[1].dispatchEvent(new w.Event("toggle"));
    return new Promise((r) => setTimeout(r, 20));
  }).then(function () {
    const box = lines[1].querySelector(".mtq-col-list");
    check("college items: a failed list says so, never an empty list", /did not load/.test(box.textContent) && !box.querySelector("ul"));
    check("college items: and reads again on the next open", !lines[1].getAttribute("data-read"));
    check("college items: the sources line names the view", /program_record_college_items/.test(root.innerHTML));
  });
})().then(function () {
  // jgetAll: a full page asks for the next; a failed page fails the whole read.
  const w = makeWin({ teamPass: "p" });
  const ranges = [];
  w.fetch = function (url, o) {
    ranges.push(o.headers.Range);
    const n = o.headers.Range === "0-999" ? 1000 : 3;
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(new Array(n).fill({ college: "X" })) });
  };
  return w.CPL_MAP_QUEUE._jgetAll("https://x/rest/v1/program_record_college_items?select=college").then(function (rows) {
    check("paged read: past the 1,000-row cap it reads the next page", ranges.join(",") === "0-999,1000-1999" && rows.length === 1003);
    w.fetch = function () { return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve(null) }); };
    return w.CPL_MAP_QUEUE._jgetAll("https://x/rest/v1/program_record_college_items?select=college");
  }).then(function (rows) {
    check("paged read: a failed page is null, never a short list", rows === null);
  });
}).then(report);

// ── S705: exhibits with no credit recommendation (Sam, 2026-11-22: "add the MAP team worklist for flagged exhibits") ──
{
  const REV = { written_at: "2026-11-22T06:00:00Z", colleges: ["Las Positas College", "Norco College"], held: [
    { raw: "HS Articulation - Welding", colleges: [0], ids: ["MAPCXH-W-1-001"], credit_recs: [], local_courses: [] },
    { raw: "Fire Technology 1", colleges: [0], ids: ["MAPCXH-F-1-001"], credit_recs: [["FST 1", "3 hours"]], local_courses: [[0, "FST 1", "Fire", 3]] },
    { raw: "Old card", colleges: [1], ids: ["MAPX-1"] }] };
  const q1 = byId(makeWin().CPL_MAP_QUEUE._buildQueue(Object.assign({}, FULL, { review: REV }), NOW));
  check("⭐ S705: an exhibit with no credit recommendation is counted on the MAP team's queue, named with its college and id",
    q1["exhibits-no-cr"] && q1["exhibits-no-cr"].count === 1 && /HS Articulation - Welding \(Las Positas College; MAPCXH-W-1-001\)/.test(q1["exhibits-no-cr"].detail)
    && q1["exhibits-no-cr"].personWaiting === true);
  // The exhibit titles left the Exhibits tab for College Collections (2026-12-27), so the item's link goes there.
  const w1 = makeWin({ teamPass: "p" }), go = w1.document.getElementById("map-queue-root");
  w1.CPL_MAP_QUEUE._state.items = [q1["exhibits-no-cr"]];
  const went = [];
  w1.CPL_TABS = { navigate: function (tab, view) { went.push(tab + "/" + view); } };
  w1.CPL_MAP_QUEUE.render(go);
  const goLink = go.querySelector("[data-goto]");
  check("its Go to link opens the Exhibits list in College Collections", goLink && goLink.getAttribute("href") === "#commons/lists/exhibits"
    && goLink.textContent === "Go to Exhibits, in College Collections");
  goLink.click();
  check("pressed, it opens that list, not only the Commons", went.join("|") === "commons/lists/exhibits", went.join("|"));
  const old = { written_at: REV.written_at, colleges: REV.colleges, held: [{ raw: "Old card", ids: ["MAPX-1"] }] };
  const q2 = byId(makeWin().CPL_MAP_QUEUE._buildQueue(Object.assign({}, FULL, { review: old }), NOW));
  check("S705: a review file built before credit_recs reads unknown, never zero", q2["exhibits-no-cr"].state === "unknown" && q2["exhibits-no-cr"].count === null);
  const q3 = byId(makeWin().CPL_MAP_QUEUE._buildQueue(Object.assign({}, FULL, { review: null }), NOW));
  check("S705: an unread review file reads unknown", q3["exhibits-no-cr"].state === "unknown");

  // S708: the statewide list (`no_cr`, every exhibit in MAP's statewide data) wins over the held cards once the nightly
  // rebuild writes it; each college line opens its own list in place, each MAP id linking to MAP in a new tab.
  const SW = Object.assign({}, REV, { no_cr: { of: 3085, owners_read: "2026-10-26T23:35Z", rows: [
    { id: "MAPA-1", title: "Portrait Photography", type: "Credit By Exam", college: "Santa Ana College" },
    { id: "MAPB-1", title: "Creative Careers Dance", type: "Credit By Exam", college: "Cabrillo College" },
    { id: "MAPB-2", title: "Creative Careers Art History", type: "Credit By Exam", college: "Cabrillo College" },
    { id: "MAPZ-9", title: "GRART 115 Website Design", type: "Credit By Exam", college: "" }] } });
  const w4 = makeWin();
  const q4 = byId(w4.CPL_MAP_QUEUE._buildQueue(Object.assign({}, FULL, { review: SW }), NOW));
  const it4 = q4["exhibits-no-cr"];
  check("⭐ S708: the worklist counts every statewide exhibit with no credit recommendation, not only the held cards",
    it4.count === 4 && it4.personWaiting === true && /4 MAP exhibits of the 3085/.test(it4.detail) && /at 2 colleges/.test(it4.detail));
  check("S708: colleges list the most exhibits first, and an exhibit with no named owner sits last in words",
    it4.colleges.map(function (c) { return c.college + ":" + c.n; }).join("|")
      === "Cabrillo College:2|Santa Ana College:1|College not yet named in MAP's exhibit list:1");
  const html4 = w4.CPL_MAP_QUEUE._itemHtml(it4);
  check("S708: a college line draws its exhibits in place, each MAP id opening MAP in a new tab",
    /<summary>Cabrillo College \(2\)<\/summary><ul class="mtq-col-list"><li>Creative Careers Dance/.test(html4)
      && /href="https:\/\/cpldashboardcccco\.azurewebsites\.net\/insights\/exhibit-courses\?Exhibit=MAPB-1&amp;View=Non-Military" target="_blank" rel="noopener">MAPB-1<\/a>/.test(html4)
      && !/data-mtq-college="Cabrillo College"/.test(html4));
  check("S708: the statewide item points at no tab, since its list is on the item", it4.where === null && !/Go to Exhibits/.test(html4));
}

// ── Open figures: what each lists or opens, the state it says, and the second press ──
{
  const w = makeWin({ teamPass: "p" }), Q = w.CPL_MAP_QUEUE, r = w.document.getElementById("map-queue-root");
  Q._state.items = Q._buildQueue(Object.assign({}, FULL, { feedback: null }), NOW);
  Q.render(r);
  const figs = () => [...r.querySelectorAll(".cpl-figs > *")], n = (i) => Number(figs()[i].querySelector(".n").textContent);
  const listed = () => [...r.querySelectorAll("[data-item]")], pressed = () => figs().map((f) => f.getAttribute("aria-pressed") || "-").join();
  const all = listed().length, at = () => w.document.activeElement, waiting = Q._state.items.filter((i) => i.state === "waiting");
  check("figures: open, no box, none in use on arrival", figs().every((f) => f.tagName === "BUTTON") && !/\.mtq-stat/.test(SRC)
    && pressed() === "false,false,-,false" && n(0) === waiting.length && n(3) === 1 && n(0) < all);
  figs()[1].click();
  check("figures: ⭐ one press lists just the items it counts, says it is in use and keeps the focus", pressed() === "false,true,-,false"
    && listed().length === n(1) && listed().every((e) => /someone is waiting/.test(e.textContent)) && at() === figs()[1]);
  figs()[3].click();
  check("figures: another figure takes over", pressed() === "false,false,-,true" && listed().length === 1 && listed()[0].getAttribute("data-item") === "feedback");
  figs()[2].click();
  check("figures: the age goes to the oldest item, even one the filter had left out", pressed() === "false,false,-,false"
    && waiting.some((i) => i.id === at().getAttribute("data-item") && i.ageDays === n(2)));
  figs()[0].click(); figs()[0].click();
  check("figures: ⭐ a second press lets go: every item again", pressed() === "false,false,-,false" && listed().length === all);
  figs()[0].click(); w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: "dashboard" } })); Q.render(r);
  check("figures: the filter lasts the visit, no longer", listed().length === all);
  Q._state.items = waiting; Q.render(r);
  check("figures: ⭐ one that would list every item, or none, stays text", figs()[0].tagName === "DIV" && figs()[3].tagName === "DIV" && n(3) === 0);
}

// ── Report ──
function report() {
  let failed = 0;
  results.forEach(function (r) {
    if (!r[1]) failed++;
    console.log((r[1] ? "  ok   " : "  FAIL ") + r[0]);
  });
  console.log((results.length - failed) + "/" + results.length + " checks passed");
  if (failed) process.exit(1);
}
