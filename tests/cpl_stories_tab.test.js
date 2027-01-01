// My CPL Stories (#cpl-stories, S801, 2026-12-12): the stories manager tab over cpl_stories.
//
// Sam, 2026-12-12, in session: "I want to create the manager board as fully functional ... but gray out the pii
// collecting fields so we can't store data there yet (full name, email)"; "the stars should never be shown to the
// public. in fact, change the stars to just numbers 1-5".
//
// Guards:
//   1. ⭐ the legal name, email and release-form controls render disabled with the held line, and no request body the
//      tab sends (Add, Save, Publish, Mark as asked) carries a held key or an email-shaped value; an email typed into a
//      story field stops the save and says why beside the field; a full surname is refused before a round trip, and
//      the database's own refusal shows in plain words beside the field;
//   2. ⭐ the rating is five number buttons 1-5 with aria-pressed, never a star glyph;
//   3. ⭐ a write sends the team-phrase header (or the reviewer's bearer token and email), and never DELETE;
//   4. a missing table shows "The stories table is not set up yet" and nothing else;
//   5. the filter does not survive a re-open of the tab;
//   6. ⭐ the address round trip: #cpl-stories/story/<key> opens that story and the tab reports it; Cards reports
//      #cpl-stories/cards; Close reports #cpl-stories; logged out, only the sign-in gate shows;
//   7. the tab is wired in both HTMLs (Rule 4), in the Sierra & Team Tools group, and in a11y.config.js.
//
// S802 (Sam, 2026-12-13, the eight asks and "use full width of the window like all recent views"):
//   8. the columns sort, each header a button and aria-sort on the sorted one; the sort lasts the visit;
//   9. ⭐ College lists the 116 colleges and the 2 noncredit campuses of the identity crosswalk, with counts, and filters;
//  10. ⭐ Find a story narrows the list and Enter opens the first match's panel;
//  11. Sharpen reveals a 0-100 slider that writes frame.sharpen and draws an SVG filter;
//  12. additional photos: Use as the story's photo, Remove from this story; several files chosen add them all;
//  13. the logo checkbox writes show_logo; with no logo the panel says so and offers the upload; logoSlug is exported;
//  14. ⭐ the deck reader matches a slide to a story, skips an ambiguous Jr./Sr. slide and a small picture, uploads
//      and saves; and ⭐ until the S802 migration applies, no write carries photos or show_logo;
//  15. no story shows a blank: initials and "No photo yet", or "Photo did not load";
//  16. ⭐ one sans-serif family, the titles excepted (the Team Library's Georgia title, S803), the wash, and the full
//      width (the 1400px cap dropped).
//
// Run: node tests/cpl_stories_tab.test.js
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { TextDecoder } = require("util");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("cpl_stories.js", "utf8");
const ROWS = [
  { id: "11111111-1111-1111-1111-111111111111", story_key: "valencia", display_name: "Valencia P.", college: "Chaffey College",
    path: "Juvenile corrections → Criminal justice", units: "12", units_label: "", units_note: "", headline: "Her work counted.",
    short_story: "Twelve units for work she already did.", story: "Long story.", full_story: "Full story. It has words.", quote: "",
    agency: "", issuer: "", transfer: "", include_credential: false, rating: 4, status: "Published", status_why: "", look: [],
    consent: "Not recorded", consent_date: null, release: { name: false, photo: false, story: false, video: false }, release_how: "",
    photo_path: null, photo_url: null, original_path: null, frame: { dx: 50, dy: 35 }, web: { name: "Valencia" }, source: "MAP website",
    updated_by: "team phrase", updated_at: "2026-12-12T12:00:00Z" },
  { id: "22222222-2222-2222-2222-222222222222", story_key: "perry", display_name: "Perry", college: "Cabrillo College",
    path: "Radiology training → Radiologic Technology", units: "8", headline: "Ordinary transfer credit wasn't an option.",
    rating: 3, status: "Draft", look: ["Check the units"], consent: "Asked", release: {}, frame: {}, web: {}, story: "", full_story: "" }
];

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: () => Promise.resolve(body), text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)),
    blob: () => Promise.resolve({}) });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));

function load(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-stories-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, sent = [], reporters = {};
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  if (!opts.signedOut && !opts.reviewer) w.localStorage.setItem("cpl_team_pass", "the-phrase");
  if (opts.reviewer) w.CPL_REVIEWER_SIGNIN = { getSession: () => ({ access_token: "tok.en.x", email: "kristen@example.org" }) };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  Object.defineProperty(w.navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.resolve() } });
  w.CPL_SESSION = {
    viewAddress: (tab, fn) => { reporters[tab] = fn; },
    arrival: (tab) => { const h = w.location.hash.replace(/^#/, ""); return h.indexOf(tab + "/") === 0 ? h.slice(tab.length + 1).split("/").map(decodeURIComponent) : null; }
  };
  w.CPL_TABS = { current: () => "cpl-stories" };
  if (!w.TextDecoder) w.TextDecoder = TextDecoder;
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    const method = init.method || "GET";
    sent.push({ url, method, headers: init.headers || {}, body: init.body });
    if (/\/storage\/v1\/object\/authenticated\//.test(url)) return /\/logos\//.test(url) && !opts.logo ? response(400, { error: "not_found" }) : response(200, {});
    if (/\/storage\/v1\/object\//.test(url)) return response(200, { Key: url.split("/object/")[1] });
    if (opts.missing) return response(404, { code: "PGRST205", message: "Could not find the table 'public.cpl_stories' in the schema cache" });
    if (method === "GET") return response(200, JSON.parse(JSON.stringify(opts.cols ? ROWS.map((r) => Object.assign({ photos: [], show_logo: false }, r, opts.cols[r.story_key] || {})) : ROWS)));
    if (opts.refuse) return response(400, { code: "23514", message: 'new row for relation "cpl_stories" violates check constraint "cpl_stories_display_name_check"' });
    const b = JSON.parse(init.body);
    return response(201, [Object.assign({ id: "33333333-3333-3333-3333-333333333333", updated_at: "2026-12-12T13:00:00Z" }, b)]);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, sent, reporters, M: w.CPL_STORIES_TAB };
}
function click(m, sel) { const b = m.doc.querySelector(sel); if (b) b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); return !!b; }
function type(m, sel, v) {
  const el = m.doc.querySelector(sel); if (!el) return false;
  el.value = v; el.dispatchEvent(new m.w.Event("input", { bubbles: true })); el.dispatchEvent(new m.w.Event("change", { bubbles: true }));
  return true;
}
const photos = (m) => (m.M._state.draft && m.M._state.draft.photos) || [];
const writes = (m) => m.sent.filter((x) => x.method !== "GET" && /cpl_stories/.test(x.url));
const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const HELD = ["legal", "email", "full_name", "release_file"];
function bodyClean(b) {
  const o = JSON.parse(b), bad = [];
  (function walk(v, k) {
    if (HELD.indexOf(k) >= 0) bad.push(k);
    if (typeof v === "string" && k !== "updated_by" && EMAIL.test(v)) bad.push(k + "=" + v);
    if (v && typeof v === "object") Object.keys(v).forEach((x) => walk(v[x], x));
  })(o, "");
  return bad;
}

(async function () {
  // ── 1. held fields ─────────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    click(m, '[data-act="add"]'); click(m, '[data-act="new"]');
    const held = ["#cst-held-legal", "#cst-held-email", "#cst-held-release"].map((s) => m.doc.querySelector(s));
    check("1: ⭐ the legal name, email and release-form controls render disabled", held.every((x) => x && x.disabled), held.map((x) => x && x.disabled).join());
    check("1: each held control says why", held.every((x) => x && /Held: student data is not stored here yet \(ruling, 2026-12-12\)\./.test(m.doc.getElementById(x.id + "-held").textContent)));
    check("1: no held control is bound to a field", held.every((x) => x && !x.hasAttribute("data-f")));
    check("1: the name field carries the plain hint", /First name and last initial, as published \(Matthew M\.\)\./.test(m.doc.getElementById("cst-panel").textContent));
    // A person types into every held control anyway, then fills the story and saves.
    held.forEach((x) => { if (x.type !== "file") { x.value = "Jordan Example jordan@example.org"; x.dispatchEvent(new m.w.Event("input", { bubbles: true })); x.dispatchEvent(new m.w.Event("change", { bubbles: true })); } });
    type(m, "#cst-f-display_name", "Jordan E.");
    type(m, "#cst-f-headline", "Credit for the work.");
    click(m, '[data-act="save"]'); await settle();
    click(m, '[data-act="publish"]'); await settle();
    click(m, '[data-act="mail"]'); click(m, '[data-act="asked"]'); await settle();
    const ws = writes(m);
    check("1: the new story's Save, then Publish and Mark as asked, each wrote", ws.map((x) => x.method).join() === "POST,PATCH,PATCH", ws.map((x) => x.method).join());
    check("1: ⭐ no request body carries a held key or an email-shaped value", ws.every((x) => bodyClean(x.body).length === 0), ws.map((x) => bodyClean(x.body)).join("|"));
    check("1: the new story's key comes from its name", ws[0] && JSON.parse(ws[0].body).story_key === "jordan-e");
    check("1: the email draft has no address field that saves", !m.doc.querySelector('#cst-panel input[type="email"]:not([disabled])'));

    // An email in a story field stops the save, with the reason beside the field.
    const n = writes(m).length;
    type(m, "#cst-f-quote", "Write me at jordan@example.org");
    click(m, '[data-act="save"]'); await settle();
    check("1: ⭐ an email typed into a story field sends nothing", writes(m).length === n);
    check("1: and says why beside the field", /An email address cannot be stored/.test((m.doc.querySelector("#cst-f-quote").parentNode.querySelector(".cst-err") || {}).textContent || ""));
    check("1: the guard itself refuses an email or a held key", m.M._guard({ quote: "a@b.co" }) && m.M._guard({ legal: "x" }) && m.M._guard({ web: { email: "" } }) && !m.M._guard({ updated_by: "k@x.org", quote: "ok" }));
    check("1: payload keeps only the table's columns", !("legal" in m.M._payload({ legal: "x", email: "y", display_name: "A" })) && !("email" in m.M._payload({ email: "y" })));
  }
  {
    // A full surname, mirrored from #4676's check, is refused before a round trip.
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const fs_ = m.M._fullSurname;
    check("1: the name check mirrors the database", fs_("Mary Ann") && fs_("Perry Smith") && !fs_("Mary Ann P.") && !fs_("Matthew M.") && !fs_("Santiago V., Jr.") && !fs_("Brody"));
    click(m, '[data-act="add"]'); click(m, '[data-act="new"]');
    type(m, "#cst-f-display_name", "Mary Ann");
    click(m, '[data-act="save"]'); await settle();
    check("1: a full surname sends nothing and says why", writes(m).length === 0 && /full surname/.test(m.doc.getElementById("cst-panel").textContent));
  }
  {
    // The database's refusal shows in plain words beside the field.
    const m = load("#cpl-stories/story/valencia", { refuse: true });
    await m.M.activate(); await settle();
    type(m, "#cst-f-headline", "A new headline.");
    click(m, '[data-act="save"]'); await settle();
    const e = m.doc.querySelector("#cst-f-display_name").parentNode.querySelector(".cst-err");
    check("1: ⭐ the database's refusal shows beside the name", !!e && /first name and last initial/.test(e.textContent), e && e.textContent);
  }

  // ── 2. the rating ──────────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories/story/valencia");
    await m.M.activate(); await settle();
    const bs = Array.from(m.doc.querySelectorAll("#cst-panel .cst-rate button"));
    check("2: ⭐ five number buttons 1-5", bs.map((b) => b.textContent).join() === "1,2,3,4,5");
    check("2: aria-pressed marks the rating", bs.map((b) => b.getAttribute("aria-pressed")).join() === "false,false,false,true,false");
    check("2: ⭐ no star glyph anywhere in the tab", !/[★☆⭐]/.test(m.doc.getElementById("cpl-stories-root").innerHTML) && !/[★☆⭐]/.test(SRC));
    click(m, '#cst-panel .cst-rate button[data-rate="2"]');
    check("2: a press moves the rating", m.doc.querySelector('#cst-panel .cst-rate button[data-rate="2"]').getAttribute("aria-pressed") === "true");
  }

  // ── 3. the gate's headers, and never DELETE ────────────────────────────────
  {
    const m = load("#cpl-stories/story/valencia");
    await m.M.activate(); await settle();
    type(m, "#cst-f-headline", "Changed.");
    click(m, '[data-act="save"]'); await settle();
    click(m, '[data-act="hide"]'); await settle();
    const ws = writes(m);
    check("3: ⭐ a write sends the team phrase", ws.length === 2 && ws.every((x) => x.headers["x-team-pass"] === "the-phrase"));
    check("3: an edit is a PATCH on the row's id", ws[0].method === "PATCH" && /id=eq\.11111111/.test(ws[0].url));
    check("3: Hide sets status Hidden", JSON.parse(ws[1].body).status === "Hidden");
    check("3: updated_by says the team phrase", JSON.parse(ws[0].body).updated_by === "team phrase");
    check("3: ⭐ never DELETE", m.sent.every((x) => x.method !== "DELETE") && !/["']DELETE["']/.test(SRC));
    check("3: editing a published story makes it a draft", JSON.parse(ws[0].body).status === "Draft");
    const r = load("#cpl-stories/story/valencia", { reviewer: true });
    await r.M.activate(); await settle();
    click(r, '[data-act="save"]'); await settle();
    const rw = writes(r)[0];
    check("3: a reviewer sign-in sends its token and names the reviewer", rw && rw.headers.Authorization === "Bearer tok.en.x" && !rw.headers["x-team-pass"] && JSON.parse(rw.body).updated_by === "kristen@example.org");
  }

  // ── 4. a missing table ─────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories", { missing: true });
    await m.M.activate(); await settle();
    const t = m.doc.getElementById("cpl-stories-root").textContent;
    check("4: ⭐ the missing table says so plainly", /The stories table is not set up yet\./.test(t), t);
    check("4: and shows nothing else", !m.doc.querySelector(".cst-t, .cst-cards, #cst-panel, [data-act]"));
  }

  // ── 5. no remembered filter ────────────────────────────────────────────────
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    click(m, '[data-filter="draft"]');
    const rows1 = m.doc.querySelectorAll(".cst-t tbody tr").length;
    check("5: the filter applies", rows1 === 1, rows1);
    m.w.dispatchEvent(new m.w.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-stories" } })); await settle();
    check("5: ⭐ a re-open starts on All", m.M._state.filter === "all" && m.doc.querySelector('[data-filter="all"]').getAttribute("aria-pressed") === "true");
    const keys = []; for (let i = 0; i < m.w.localStorage.length; i++) keys.push(m.w.localStorage.key(i));
    check("5: nothing stores the filter", keys.every((k) => k === "cpl_team_pass" || k === "cplStoriesPanelW"), keys.join());
  }

  // ── 6. addresses and the gate ──────────────────────────────────────────────
  {
    const m = load("#cpl-stories/story/valencia");
    await m.M.activate(); await settle();
    check("6: ⭐ #cpl-stories/story/<key> opens that story", /Valencia P\./.test((m.doc.getElementById("cst-ptitle") || {}).textContent || ""));
    check("6: ⭐ the tab reports the story's address", m.reporters["cpl-stories"] && m.reporters["cpl-stories"]() === "cpl-stories/story/valencia");
    check("6: the sidebar has a frozen top row with Close and a resize grip", !!m.doc.querySelector(".cst-ptop [data-act='close']") && m.doc.getElementById("cst-grip").getAttribute("role") === "separator");
    check("6: the view gives up the panel's width", m.doc.getElementById("cpl-stories-root").classList.contains("cst-beside"));
    click(m, '[data-act="close"]');
    check("6: Close reports the list", m.reporters["cpl-stories"]() === "cpl-stories" && !m.doc.getElementById("cst-panel"));
    click(m, '[data-view="cards"]');
    check("6: Cards reports #cpl-stories/cards", m.reporters["cpl-stories"]() === "cpl-stories/cards" && !!m.doc.querySelector(".cst-cards"));
    const c = load("#cpl-stories/cards");
    await c.M.activate(); await settle();
    check("6: #cpl-stories/cards opens the Cards", c.M._state.view === "cards" && !!c.doc.querySelector(".cst-cards"));
    const o = load("#cpl-stories", { signedOut: true });
    await o.M.activate(); await settle();
    check("6: ⭐ logged out, nothing is read and only the gate shows", o.sent.length === 0 && !o.doc.querySelector(".cst-t, #cst-panel") && /team phrase/.test(o.doc.getElementById("cpl-stories-root").textContent));
    check("6: the list table has header scopes and a labeled scroll region", !!(c.doc.querySelector('[data-view="list"]') && (click(c, '[data-view="list"]'), c.doc.querySelector('.cst-wrap[role="region"][aria-label]')) && c.doc.querySelectorAll('.cst-t th[scope="col"]').length === 9));
  }

  // ── 7. wiring ──────────────────────────────────────────────────────────────
  {
    const A = fs.readFileSync("CPL_Dashboard.html", "utf8"), B = fs.readFileSync("index.html", "utf8");
    [["CPL_Dashboard.html", A], ["index.html", B]].forEach(([n, h]) => {
      check("7: " + n + " has the nav button, the pane and the lazy loader",
        /<button class="cpl-tab" data-tab="cpl-stories">My CPL Stories<\/button>/.test(h) && /id="tab-cpl-stories" data-tab="cpl-stories"/.test(h) &&
        /loadScript\('cpl_stories\.js', 'CPL_STORIES_TAB'/.test(h));
    });
    check("7: in the Sierra & Team Tools group after the Library", /'library', 'cpl-stories'/.test(fs.readFileSync("nav_groups.js", "utf8")));
    check("7: measured by npm run a11y", /routes: \[\{ hash: "cpl-stories"/.test(fs.readFileSync("a11y.config.js", "utf8")));
    check("7: no raw hex color in the tab's CSS", !/#[0-9A-Fa-f]{3,6}\b(?![\w-])/.test(SRC.slice(SRC.indexOf("function ensureCss"), SRC.indexOf("function counts"))));
  }

  // ── 8. sortable columns ────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const names = () => Array.from(m.doc.querySelectorAll(".cst-t tbody [data-open]")).map((b) => b.textContent);
    const sortable = Array.from(m.doc.querySelectorAll(".cst-t th button[data-sort]")).map((b) => b.getAttribute("data-sort"));
    check("8: ⭐ name, college, path, units, rating, status and updated sort from a header button", sortable.join() === "name,college,path,units,rating,status,updated", sortable.join());
    check("8: no header is marked sorted before a press", !m.doc.querySelector(".cst-t th[aria-sort]"));
    click(m, '[data-sort="name"]');
    const th = () => m.doc.querySelector('[data-sort="name"]').closest("th");
    check("8: a first press sorts high to low and says so", names().join() === "Valencia P.,Perry" && th().getAttribute("aria-sort") === "descending"
      && th().querySelectorAll(".cst-dir").length === 1, names().join());
    click(m, '[data-sort="name"]');
    check("8: ⭐ a second press sorts low to high", names().join() === "Perry,Valencia P." && th().getAttribute("aria-sort") === "ascending", names().join());
    click(m, '[data-sort="name"]');
    check("8: ⭐ a third press clears the sort (Sam, 2026-12-16: three clicks)", !m.doc.querySelector(".cst-t th[aria-sort]")
      && !m.doc.querySelector(".cst-t .cst-dir") && m.M._state.sort === null);
    click(m, '[data-sort="units"]');
    check("8: units sort as numbers, high first, and only the sorted header carries aria-sort", names().join() === "Valencia P.,Perry" && m.doc.querySelectorAll(".cst-t th[aria-sort]").length === 1);
    m.w.dispatchEvent(new m.w.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-stories" } })); await settle();
    check("8: the sort lasts the visit only", m.M._state.sort === null && !m.doc.querySelector(".cst-t th[aria-sort]"));
  }

  // ── 9. the College filter ──────────────────────────────────────────────────
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const sel = m.doc.getElementById("cst-college"), opts = Array.from(sel.options);
    const lab = m.doc.querySelector('label[for="cst-college"]');
    check("9: a select labeled College", !!lab && /^College/.test(lab.textContent.trim()));
    check("9: ⭐ All colleges and then 118 colleges", opts[0].value === "" && opts[0].textContent === "All colleges" && opts.length === 119, opts.length);
    const dir = path.join("kb", "college_identity"), newest = fs.readdirSync(dir).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && fs.existsSync(path.join(dir, d, "crosswalk.json"))).sort().pop();
    const cw = JSON.parse(fs.readFileSync(path.join(dir, newest, "crosswalk.json"), "utf8")).colleges
      .filter((c) => c.entity_kind === "college" || c.entity_kind === "continuing_education").map((c) => c.college_name).sort();
    check("9: ⭐ the list is the newest identity crosswalk's 116 colleges and 2 noncredit campuses", cw.length === 118 && JSON.stringify(m.M._colleges.slice().sort()) === JSON.stringify(cw),
      cw.filter((c) => m.M._colleges.indexOf(c) < 0).join());
    check("9: NOCE and SDCCE are on it", opts.some((o) => o.value === "North Orange Continuing Education") && opts.some((o) => o.value === "San Diego College of Continuing Education"));
    const values = opts.slice(1).map((o) => o.value), sorted = values.slice().sort((a, b) => a.normalize("NFD").toLowerCase().localeCompare(b.normalize("NFD").toLowerCase()));
    check("9: alphabetical", JSON.stringify(values) === JSON.stringify(sorted));
    check("9: a college with stories shows its count", opts.some((o) => o.textContent === "Cabrillo College (1)") && opts.some((o) => o.textContent === "Allan Hancock College"));
    sel.value = "Cabrillo College"; sel.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    const shownNames = Array.from(m.doc.querySelectorAll(".cst-t tbody [data-open]")).map((b) => b.textContent);
    check("9: ⭐ it filters the list", shownNames.join() === "Perry", shownNames.join());
    check("9: the summary cards' counts follow it (v8 item 4: the cards are the filter)", /^1 All$/.test(m.doc.querySelector('[data-filter="all"]').textContent));
    m.w.dispatchEvent(new m.w.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-stories" } })); await settle();
    check("9: the college lasts the visit only", m.M._state.college === "" && m.doc.getElementById("cst-college").value === "");
  }

  // 9b (S807): a story's "Barstow College" is the crosswalk's "Barstow Community College": one option, and it filters.
  {
    const m = load("#cpl-stories", { cols: { valencia: { college: "Barstow College" } } });
    await m.M.activate(); await settle();
    const sel = m.doc.getElementById("cst-college"), opts = Array.from(sel.options);
    const bar = opts.filter((o) => /Barstow/.test(o.value));
    check("9b: ⭐ Barstow shows once, under the crosswalk's name, with its story counted",
      bar.length === 1 && bar[0].textContent === "Barstow Community College (1)" && opts.length === 119, bar.map((o) => o.textContent).join("|"));
    sel.value = "Barstow Community College"; sel.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    const shown = Array.from(m.doc.querySelectorAll(".cst-t tbody [data-open]")).map((b) => b.textContent);
    check("9b: ⭐ choosing it shows the Barstow College story", shown.join() === "Valencia P.", shown.join());
    const ks = {}, clash = m.M._colleges.filter((c) => { const k = m.M._collegeKey(c); const hit = ks[k]; ks[k] = c; return hit; });
    check("9b: no two listed colleges share a key", clash.length === 0, clash.join());
  }

  // ── 10. Find a story ───────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const q = m.doc.getElementById("cst-q");
    check("10: a search box labeled Find a story", !!q && /Find a story/.test(m.doc.querySelector('label[for="cst-q"]').textContent));
    q.focus(); q.value = "college"; q.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("10: a word both stories hold keeps both and opens neither", m.doc.querySelectorAll(".cst-t tbody tr").length === 2 && !m.doc.getElementById("cst-panel"));
    check("10: the box keeps the focus as the list narrows", m.doc.activeElement && m.doc.activeElement.id === "cst-q");
    const q2 = m.doc.getElementById("cst-q");
    q2.dispatchEvent(new m.w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    check("10: ⭐ Enter opens the first match's panel and address", !!m.doc.getElementById("cst-panel") && /^cpl-stories\/story\//.test(m.reporters["cpl-stories"]()));
    click(m, '[data-act="close"]');
    const q3 = m.doc.getElementById("cst-q");
    q3.value = "radiolog"; q3.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("10: ⭐ a search down to one story opens it", m.M._state.sel === "perry" && m.reporters["cpl-stories"]() === "cpl-stories/story/perry");
    const q4 = m.doc.getElementById("cst-q");
    q4.value = "zzzz nobody"; q4.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("10: no match says so", /No story matches this filter/.test(m.doc.getElementById("cpl-stories-root").textContent));
  }

  // ── 11. Sharpen ────────────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories/story/valencia", { cols: { valencia: { photo_url: "https://map.rccd.edu/valencia.jpg" } } });
    await m.M.activate(); await settle();
    check("11: no slider until Sharpen is pressed", !m.doc.getElementById("cst-fr-sharpen") && m.doc.querySelector('[data-act="sharpen"]').getAttribute("aria-expanded") === "false");
    click(m, '[data-act="sharpen"]');
    const sl = m.doc.getElementById("cst-fr-sharpen");
    check("11: ⭐ Sharpen reveals a 0-100 slider labeled Sharpen", !!sl && sl.min === "0" && sl.max === "100" && /^Sharpen: 0 of 100/.test(m.doc.querySelector('label[for="cst-fr-sharpen"]').textContent));
    sl.value = "60"; sl.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("11: the value shows beside the label", m.doc.querySelector('[data-live="frame.sharpen"]').textContent === "60");
    const f = m.doc.getElementById("cst-sharp-60");
    check("11: an SVG unsharp filter is drawn for the amount", !!f && /^0 -0\.720 0 -0\.720 3\.880 -0\.720 0 -0\.720 0$/.test(f.firstChild.getAttribute("kernelMatrix")), f && f.firstChild.getAttribute("kernelMatrix"));
    click(m, '[data-act="save"]'); await settle();
    const b = JSON.parse(writes(m)[0].body);
    check("11: the filter is applied to the framed photo", /filter:url\(#cst-sharp-60\)/.test(m.doc.getElementById("cst-frame-img").getAttribute("style")));
    check("11: ⭐ the save writes frame.sharpen and leaves the photo alone", b.frame.sharpen === 60 && b.photo_path === null && b.photo_url === "https://map.rccd.edu/valencia.jpg");
  }

  // ── 12. additional photos ──────────────────────────────────────────────────
  {
    const more = [{ path: "stories/valencia-1-1.jpg", source: "Story deck, slide 4 (image3.jpeg)", added: "2026-12-13" }, { path: "stories/valencia-1-2.jpg", source: "Uploaded a.jpg", added: "2026-12-13" }];
    const m = load("#cpl-stories/story/valencia", { cols: { valencia: { photos: more, photo_path: "stories/valencia-0.jpg", original_path: "stories/valencia-0.jpg" } } });
    await m.M.activate(); await settle();
    check("12: the strip shows each additional photo", m.doc.querySelectorAll("#cst-panel .cst-strip li").length === 2);
    click(m, '[data-usephoto="1"]');
    check("12: ⭐ Use as the story's photo sets photo_path, keeps the original and resets the frame",
      m.M._state.draft.photo_path === "stories/valencia-1-2.jpg" && m.M._state.draft.original_path === "stories/valencia-0.jpg" && m.M._state.draft.frame.dx === 50);
    click(m, '[data-rmphoto="0"]');
    click(m, '[data-act="save"]'); await settle();
    const b = JSON.parse(writes(m)[0].body);
    check("12: ⭐ Remove takes it off the array only, and nothing is deleted", b.photos.length === 1 && b.photos[0].path === "stories/valencia-1-2.jpg" && m.sent.every((x) => x.method !== "DELETE"));
    const input = m.doc.getElementById("cst-file");
    check("12: the upload takes several files", input && input.multiple);
    const files = [new m.w.File(["a"], "a.png", { type: "image/png" }), new m.w.File(["b"], "b.jpg", { type: "image/jpeg" })];
    Object.defineProperty(input, "files", { value: files });
    input.dispatchEvent(new m.w.Event("change", { bubbles: true })); await settle(); await settle();
    const ups = m.sent.filter((x) => x.method === "POST" && /storage\/v1\/object\/cpl-library\/stories\/valencia-\d+-[12]\.(png|jpg)$/.test(x.url));
    check("12: ⭐ choosing several uploads each and adds them all", ups.length === 2 && photos(m).length === 3, ups.length + " " + photos(m).length);
  }

  // ── 13. the college logo ───────────────────────────────────────────────────
  {
    const m = load("#cpl-stories/story/valencia", { cols: {} });
    await m.M.activate(); await settle(); await settle(); await settle(); await settle(); await settle();
    const box = m.doc.getElementById("cst-f-show_logo");
    check("13: a checkbox says Show the college logo below the story", !!box && /Show the college logo below the story/.test(box.parentNode.textContent));
    check("13: ⭐ with no logo on file the panel says so and offers the upload", /No logo for this college yet/.test(m.doc.getElementById("cst-panel").textContent) && !!m.doc.querySelector('[data-act="logo"]'));
    const tried = m.sent.filter((x) => /\/authenticated\/cpl-library\/stories\/logos\//.test(x.url)).map((x) => x.url.split("/logos/")[1]);
    check("13: the tab looks for stories/logos/<slug> as png, jpg, webp and svg", tried.join() === "chaffey-college.png,chaffey-college.jpg,chaffey-college.webp,chaffey-college.svg", tried.join());
    check("13: logoSlug is exported and plain", m.M.logoSlug("Cañada College") === "canada-college" && m.M.logoSlug("Mt. San Antonio College") === "mt-san-antonio-college");
    box.checked = true; box.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    click(m, '[data-act="save"]'); await settle();
    check("13: ⭐ the checkbox writes show_logo", JSON.parse(writes(m)[0].body).show_logo === true);
    check("13: ⭐ ticking the logo box leaves a published story Published", JSON.parse(writes(m)[0].body).status === "Published" && !/Edited after it was published/.test(writes(m)[0].body), JSON.parse(writes(m)[0].body).status);
    const g = load("#cpl-stories/story/valencia", { cols: { valencia: { show_logo: true } }, logo: true });
    await g.M.activate(); await settle(); await settle(); await settle();
    // Sam, 2026-12-18 (on #5045): no explanatory text on the previews, so the logo note under them went; the logo on
    // file shows in the panel's College logo section, and the heroes draw it from the published story.
    check("13: with a logo and the box on, the panel shows the logo on file", !!g.doc.querySelector('#cst-panel img.cst-logo[alt="Chaffey College logo"]') &&
      !g.doc.querySelector('#cst-prev p.cst-dim'));
  }

  // ── 14. the deck ───────────────────────────────────────────────────────────
  {
    // A stored (method 0) zip, as a deck would be, with three slides.
    function crcless(entries) {
      const parts = [], cd = []; let off = 0;
      for (const [name, data] of entries) {
        const n = Buffer.from(name), d = Buffer.isBuffer(data) ? data : Buffer.from(data);
        const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt32LE(d.length, 18); lh.writeUInt32LE(d.length, 22); lh.writeUInt16LE(n.length, 26);
        const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt32LE(d.length, 20); ch.writeUInt32LE(d.length, 24); ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(off, 42);
        parts.push(lh, n, d); cd.push(ch, n); off += 30 + n.length + d.length;
      }
      const cdb = Buffer.concat(cd), e = Buffer.alloc(22);
      e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cdb.length, 12); e.writeUInt32LE(off, 16);
      return Buffer.concat(parts.concat([cdb, e]));
    }
    const png = (w, h) => { const b = Buffer.alloc(33); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0); b.write("IHDR", 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
    const slide = (t) => '<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree>' +
      '<p:sp><p:txBody><a:p><a:r><a:t>' + t + '</a:t></a:r></a:p></p:txBody></p:sp><p:pic><p:blipFill><a:blip r:embed="rId2"/><a:srcRect l="20000" t="10000"/></p:blipFill></p:pic></p:spTree></p:cSld></p:sld>';
    const rels = (img) => '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/' + img + '"/></Relationships>';
    const zip = crcless([
      ["ppt/slides/slide1.xml", slide("Valencia P. earned 12 units at Chaffey College")], ["ppt/slides/_rels/slide1.xml.rels", rels("image1.png")],
      ["ppt/slides/slide2.xml", slide("Santiago V., Sr. and Santiago V., Jr. at Norco College")], ["ppt/slides/_rels/slide2.xml.rels", rels("image2.png")],
      ["ppt/slides/slide3.xml", slide("Perry, Cabrillo College")], ["ppt/slides/_rels/slide3.xml.rels", rels("image3.png")],
      ["ppt/media/image1.png", png(1200, 900)], ["ppt/media/image2.png", png(800, 600)], ["ppt/media/image3.png", png(120, 90)]
    ]);
    const m = load("#cpl-stories", { cols: {} });
    await m.M.activate(); await settle();
    check("14: the image header reader reads a PNG's size", JSON.stringify(m.M._imageSize(new Uint8Array(png(1200, 900)))) === '{"w":1200,"h":900}');
    const ab = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.length);
    const deck = await m.M._readDeck(ab);
    check("14: ⭐ the zip reader finds each slide's words and its picture as stored", deck.slides.length === 3 && /Valencia P\./.test(deck.slides[0].text) && deck.slides[0].media[0] === "ppt/media/image1.png", JSON.stringify(deck.slides.map((s) => s.media)));
    const more = [{ story_key: "santiagojr", display_name: "Santiago V., Jr." }, { story_key: "santiagosr", display_name: "Santiago V., Sr." }];
    const mt = m.M._matchSlides(deck.slides, ROWS.concat(more));
    check("14: ⭐ a slide naming one story matches it", (mt.picks.valencia || []).length === 1 && (mt.picks.perry || []).length === 1);
    check("14: ⭐ a slide naming Jr. and Sr. is skipped and listed", mt.ambiguous.length === 1 && mt.ambiguous[0].slide === 2 && !mt.picks.santiagojr && !mt.picks.santiagosr);
    const jr = m.M._matchSlides([{ n: 9, text: "Santiago V. Jr. finished his degree", media: ["ppt/media/x.png"] }], ROWS.concat(more));
    check("14: a Jr. slide matches the Jr. story only", !!jr.picks.santiagojr && !jr.picks.santiagosr && !jr.ambiguous.length);
    check("14: first name and last initial match", !!m.M._matchSlides([{ n: 1, text: "VALENCIA Perez, criminal justice", media: ["m.png"] }], ROWS).picks.valencia);
    // The whole path: Add photos from the deck, review, Upload these.
    more.forEach((r) => m.M._state.rows.push(Object.assign({ id: "4444" + r.story_key, college: "Norco College", photos: [], show_logo: false, status: "Draft" }, r)));
    click(m, '[data-act="deck"]');
    const inp = m.doc.getElementById("cst-deck-file");
    Object.defineProperty(inp, "files", { value: [{ name: "stories.pptx", arrayBuffer: () => Promise.resolve(ab) }] });
    inp.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    for (let i = 0; i < 8; i++) await settle();
    const box = m.doc.querySelector(".cst-deck");
    check("14: the review lists Valencia with a checked picture, and names the small and the ambiguous", !!box && /Valencia P\./.test(box.textContent) && box.querySelectorAll('input[data-deckpick]:checked').length === 1 &&
      /1 under 200 pixels/.test(box.textContent) && /slide 2 \(Santiago V\., Jr\., Santiago V\., Sr\.\)|slide 2 \(Santiago V\., Sr\., Santiago V\., Jr\.\)/.test(box.textContent), box && box.textContent.slice(0, 400));
    click(m, '[data-act="deckupload"]');
    for (let i = 0; i < 8; i++) await settle();
    const up = m.sent.filter((x) => x.method === "POST" && /\/object\/cpl-library\/stories\/valencia-\d+-1\.png$/.test(x.url));
    const w = writes(m).filter((x) => /id=eq\.11111111/.test(x.url));
    const b = w[0] && JSON.parse(w[0].body);
    check("14: ⭐ Upload these files it in the bucket as a dropped photo would", up.length === 1);
    check("14: ⭐ and saves it as an additional photo, the story's photo when it had none", b && b.photos.length === 1 && b.photos[0].path === b.photo_path && b.original_path === b.photo_path && /slide 1/.test(b.photos[0].source), w[0] && w[0].body);
    check("14: a published story the deck gave a first photo becomes a draft", b && b.status === "Draft");
    check("14: the report says what happened in words", /Uploaded 1 photos and saved 1 stories\. Skipped 1 slides that name more than one story\./.test(m.doc.querySelector(".cst-deck").textContent));
    // Before the migration: no photos or show_logo in any write, and the deck waits.
    const o = load("#cpl-stories/story/valencia");
    await o.M.activate(); await settle();
    type(o, "#cst-f-headline", "Changed.");
    click(o, '[data-act="save"]'); await settle();
    const ob = JSON.parse(writes(o)[0].body);
    check("14: ⭐ before the migration applies, a write carries neither photos nor show_logo", !("photos" in ob) && !("show_logo" in ob));
    check("14: and the panel says the choices open once it applies", /open once the database update/.test(o.doc.getElementById("cst-panel").textContent) && !o.doc.getElementById("cst-f-show_logo"));
    check("14: the read never names a column", o.sent.filter((x) => x.method === "GET" && /rest\/v1\/cpl_stories/.test(x.url)).every((x) => /select=\*/.test(x.url)));
  }

  // ── 15. no blank photo ─────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const ph = m.doc.querySelector(".cst-t tbody tr .cst-noimg");
    check("15: ⭐ a story with no photo shows its initials and No photo yet", !!ph && /VP|P/.test(ph.textContent) && /No photo yet/.test(ph.textContent) && ph.getAttribute("role") === "img");
    check("15: initials read the name", m.M._initials("Valencia P.") === "VP" && m.M._initials("Santiago V., Jr.") === "SV" && m.M._initials("Perry") === "P");
    const u = load("#cpl-stories", { cols: { perry: { photo_url: "https://map.rccd.edu/perry.jpg" } } });
    await u.M.activate(); await settle();
    const img = u.doc.querySelector('.cst-t img[src="https://map.rccd.edu/perry.jpg"]');
    check("15: a photo_url shows as a picture", !!img);
    img.dispatchEvent(new u.w.Event("error"));
    check("15: ⭐ a picture that fails says Photo did not load", /Photo did not load/.test(u.doc.querySelector(".cst-t").textContent) && !u.doc.querySelector('.cst-t img[src="https://map.rccd.edu/perry.jpg"]'));
    u.M.render();
    check("15: and keeps saying so after a redraw", /Photo did not load/.test(u.doc.querySelector(".cst-t").textContent));
  }

  // ── 16. the look ───────────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories/story/valencia");
    await m.M.activate(); await settle();
    const css = m.doc.getElementById("cst-css").textContent + m.doc.getElementById("cst-tokens").textContent;
    // S803 (Sam, 2026-12-13: "match on the manager page the same title font format as the team library"): the page title
    // and the panel's title take the Team Library's Georgia title; nothing else on the view does.
    const serifRules = (css.match(/[^}]*Georgia[^}]*\}/g) || []).map((r) => r.trim());
    check("16: ⭐ Georgia only on the two titles (the page title and the panel's), in the Library's bold blue",
      serifRules.length === 2 && /\.cst-head h2\{/.test(serifRules[0]) && /\.cst-ptop h3\{/.test(serifRules[1]) &&
      serifRules.every((r) => /font-weight:700/.test(r) && /color:var\(--lib-hero-title\)/.test(r)) &&
      /font-size:clamp\(2\.6rem,1\.6rem \+ 3\.4vw,4\.1rem\);line-height:\.98;letter-spacing:-\.035em/.test(serifRules[0]), serifRules.join(" | "));
    check("16: ⭐ one sans-serif family on the view and the panel", /--cst-sans:Inter,ui-sans-serif,system-ui,sans-serif/.test(css) && /#cpl-stories-root,#cpl-stories-root \*\{font-family:var\(--cst-sans\);\}/.test(css));
    const rootClone = m.doc.getElementById("cpl-stories-root").cloneNode(true);
    rootClone.querySelectorAll("iframe").forEach((f) => f.remove());  // a framed real view carries its own page's fonts
    check("16: no serif in the rendered markup either (outside the framed real views)", !/Georgia|font-family:\s*serif/i.test(rootClone.innerHTML));
    check("16: ⭐ the white-to-blue wash, from the Library's tokens", /#tab-cpl-stories\{[^}]*linear-gradient\(90deg,var\(--lib-wash-top\) 0%,var\(--lib-wash-top\) 51%,var\(--lib-page\) 72%,var\(--lib-hero-end\) 100%\)/.test(css));
    check("16: ⭐ the full width: the tab drops the 1400px cap, as Commons does", /#tab-cpl-stories \.main-container\{max-width:none;/.test(css));
    check("16: the list is a fixed-layout table with a colgroup", /\.cst-t\{width:100%;[^}]*table-layout:fixed;/.test(css) && m.doc.querySelectorAll(".cst-t colgroup col").length === 9);
    check("16: every light token has a dark counterpart", (() => {
      const light = (css.match(/#tab-cpl-stories \{([^}]*)\}/) || [])[1] || "", dark = (css.match(/:root\[data-theme="dark"\] #tab-cpl-stories \{([^}]*)\}/) || [])[1] || "";
      const names = (t) => (t.match(/--cst-[a-z0-9-]+/g) || []).filter((n) => n !== "--cst-sans");
      return names(light).length > 10 && names(light).every((n) => names(dark).indexOf(n) >= 0);
    })());
    check("16: no glyph or emoji in the tab's text", !/[\u{1F300}-\u{1FAFF}☀-➿]/u.test(m.doc.getElementById("cpl-stories-root").textContent));
  }

  // ── 17. Save on top, a filled Save, and autosave (Sam, 2026-12-14) ───────────
  // "the save should be a normal button and we need another save button on top--though it should really auto save on entry"
  {
    const m = load("#cpl-stories/story/valencia");
    await m.M.activate(); await settle();
    const top = m.doc.querySelector('.cst-ptop [data-acts="top"]'), bottom = m.doc.querySelector('[data-acts="bottom"]');
    check("17: ⭐ Save, Publish and Hide sit in the panel's frozen top row and again at its foot",
      top && bottom && ["save", "publish", "hide"].every((a) => top.querySelector('[data-act="' + a + '"]') && bottom.querySelector('[data-act="' + a + '"]')));
    check("17: ⭐ Save is the one filled button (cst-go); Publish and Hide stay underlined words",
      top.querySelector('[data-act="save"]').className === "cst-go" && top.querySelector('[data-act="publish"]').className === "cst-w" &&
      /\.cst-go\{[^}]*background:var\(--cst-link\)/.test(m.doc.head.innerHTML));
    // The sync carries a saved edit on a story already public too (#4845); the hint says so, and names no hour: the hourly schedule fired once in its first 21 hours (S815).
    check("17: the top row says edits save themselves and when the public pages change",
      /Edits save themselves as you type\. Publish, Hide and edits to a story already public reach the public pages at the next Stories sync\./.test(m.doc.querySelector(".cst-ptop").textContent));
    const before = writes(m).length;
    type(m, "#cst-f-headline", "Her work counted twice.");
    await settle();
    check("17: no write the moment a key is pressed", writes(m).length === before);
    await new Promise((r) => setTimeout(r, 1700)); await settle();
    const w1 = writes(m).slice(before);
    check("17: ⭐ an edit saves itself about 1.5 seconds after the typing stops: one PATCH carrying the words",
      w1.length === 1 && w1[0].method === "PATCH" && JSON.parse(w1[0].body).headline === "Her work counted twice.", JSON.stringify(w1.map((x) => x.method)));
    // Words typed while a save is on its way stay, and the next autosave carries them.
    type(m, "#cst-f-headline", "First words.");
    click(m, '[data-act="save"]');
    type(m, "#cst-f-headline", "Typed during the save.");
    await settle();
    check("17: ⭐ words typed while a save is on its way are kept", m.M._state.draft.headline === "Typed during the save.", m.M._state.draft.headline);
    await new Promise((r) => setTimeout(r, 1700)); await settle();
    const last = writes(m).slice(-1)[0];
    check("17: and the next autosave carries them", JSON.parse(last.body).headline === "Typed during the save.", last && last.body.slice(0, 120));
    // A new story waits for its first Save.
    const n = load("#cpl-stories");
    await n.M.activate(); await settle();
    click(n, '[data-act="add"]'); click(n, '[data-act="new"]');
    type(n, "#cst-f-display_name", "Jordan E.");
    await new Promise((r) => setTimeout(r, 1700)); await settle();
    check("17: a new story does not save itself before its first Save", writes(n).length === 0 && /Save once to start/.test(n.doc.querySelector(".cst-ptop").textContent));
  }

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + name + (ok || why === undefined ? "" : "  -- " + why)); if (!ok) fail++; }
  console.log("cpl_stories_tab.test.js: " + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
