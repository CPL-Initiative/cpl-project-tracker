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
// Run: node tests/cpl_stories_tab.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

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
  if (!opts.signedOut && !opts.reviewer) w.localStorage.setItem("cpl_team_pass", "the-phrase");
  if (opts.reviewer) w.CPL_REVIEWER_SIGNIN = { getSession: () => ({ access_token: "tok.en.x", email: "kristen@example.org" }) };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  Object.defineProperty(w.navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.resolve() } });
  w.CPL_SESSION = {
    viewAddress: (tab, fn) => { reporters[tab] = fn; },
    arrival: (tab) => { const h = w.location.hash.replace(/^#/, ""); return h.indexOf(tab + "/") === 0 ? h.slice(tab.length + 1).split("/").map(decodeURIComponent) : null; }
  };
  w.CPL_TABS = { current: () => "cpl-stories" };
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    const method = init.method || "GET";
    sent.push({ url, method, headers: init.headers || {}, body: init.body });
    if (opts.missing) return response(404, { code: "PGRST205", message: "Could not find the table 'public.cpl_stories' in the schema cache" });
    if (method === "GET") return response(200, JSON.parse(JSON.stringify(ROWS)));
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
    check("1: each held control says why", held.every((x) => x && /Held: student data is not stored here yet \(Sam, 2026-12-12\)\./.test(m.doc.getElementById(x.id + "-held").textContent)));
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
    check("6: the list table has header scopes and a labeled scroll region", !!(c.doc.querySelector('[data-view="list"]') && (click(c, '[data-view="list"]'), c.doc.querySelector('.cst-wrap[role="region"][aria-label]')) && c.doc.querySelectorAll('.cst-t th[scope="col"]').length === 6));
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

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + name + (ok || why === undefined ? "" : "  -- " + why)); if (!ok) fail++; }
  console.log("cpl_stories_tab.test.js: " + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
