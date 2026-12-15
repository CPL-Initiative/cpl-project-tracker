// My CPL Stories: Refresh now (Sam, 2026-12-15, cpl_memory library-three-asks-sam-2026-12-15: "add a Manual Refresh
// button to the Stories page that runs the deploy").
//
// The word sits in the manager's toolbar under Public pages. A press posts once to the stories-sync-now Edge Function
// (tests/stories_sync_now.test.js guards the function), which dispatches the Stories sync; the sync commits what
// changed and starts the site's deploy. Unlike the ask after a save, a press is answered in words every time.
//
// Guards, on the page's own fake clock:
//   1. ⭐ the control is a word (a <button>, no glyph), labeled Refresh now, in a group named Public pages, with a line
//      that says what it runs;
//   2. ⭐ a press makes ONE request, at once, with the team phrase and no body, and says the refresh started;
//   3. a run already waiting says so; the word is off while the answer is awaited and on again after;
//   4. ⭐ a press drops the ask a save still owed: the minute passes and no second request follows;
//   5. ⭐ too_soon says how long, starts the refresh then (once), and a later save's minute does not cancel it;
//   6. a failure (404, 503, a rejected fetch) says so plainly and names the hourly sync; a 401 names the phrase;
//   7. with a story open the answer shows in the panel; a reviewer's press carries the reviewer's token.
//
// Run: node tests/cpl_stories_refresh_now.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("cpl_stories.js", "utf8");
const SYNC = /\/functions\/v1\/stories-sync-now$/;
const base = (k, name, extra) => Object.assign({ id: "id-" + k, story_key: k, display_name: name, college: "Cabrillo College", path: "a → b", units: "6",
  headline: "Head", short_story: "", story: "", full_story: "", quote: "", rating: null, status: "Published", status_why: "", look: [],
  consent: "Not recorded", release: {}, frame: {}, web: {}, updated_at: "2026-12-15T12:00:00Z" }, extra || {});
const ROWS = [base("corey", "Corey B."), base("amy", "Amy R."), base("ben", "Ben S.", { status: "Draft" })];

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: () => (typeof body === "string" ? Promise.reject(new Error("not json")) : Promise.resolve(body)),
    text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)) });
}
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0)); };

// The page's own clock: setTimeout and clearTimeout replaced before the script loads, advanced by the test.
function clock(w) {
  let now = 0, seq = 0;
  const q = [];
  w.setTimeout = function (fn, ms) { const t = { id: ++seq, at: now + (Number(ms) || 0), fn: fn }; q.push(t); return t.id; };
  w.clearTimeout = function (id) { const k = q.findIndex((t) => t.id === id); if (k >= 0) q.splice(k, 1); };
  return {
    now: () => now,
    advance: async function (ms) {
      const end = now + ms;
      for (;;) {
        q.sort((a, b) => a.at - b.at || a.id - b.id);
        if (!q.length || q[0].at > end) break;
        const t = q.shift(); now = t.at; t.fn(); await settle();
      }
      now = end; await settle();
    }
  };
}

function load(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-stories-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, sent = [];
  const c = clock(w);
  if (opts.reviewer) w.CPL_REVIEWER_SIGNIN = { getSession: () => ({ access_token: "tok.en.x", email: "kristen@example.org" }) };
  else w.localStorage.setItem("cpl_team_pass", "the-phrase");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = {
    viewAddress: () => {},
    arrival: (tab) => { const h = w.location.hash.replace(/^#/, ""); return h.indexOf(tab + "/") === 0 ? h.slice(tab.length + 1).split("/").map(decodeURIComponent) : null; }
  };
  w.CPL_TABS = { current: () => "cpl-stories" };
  const answers = (opts.sync || [{ status: 200, body: { ok: true, queued: true, already: false, by: "team" } }]).slice();
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    const method = init.method || "GET";
    sent.push({ url, method, headers: init.headers || {}, body: init.body, at: c.now() });
    if (SYNC.test(url)) {
      const a = answers.length > 1 ? answers.shift() : answers[0];
      if (a === "reject") return Promise.reject(new TypeError("Failed to fetch"));
      return response(a.status, a.body);
    }
    if (/my-cpl-story\/index\.html/.test(url)) return response(200, "<html></html>");
    if (/\/storage\/v1\//.test(url)) return response(400, { error: "not_found" });
    if (method === "GET") return response(200, ROWS.map((r) => Object.assign({ photos: [], show_logo: false, display_order: null }, r)));
    if (opts.refuse) return response(500, { message: "down" });
    const b = JSON.parse(init.body), id = decodeURIComponent((/id=eq\.([^&]+)/.exec(url) || [])[1] || "");
    const row = ROWS.filter((r) => r.id === id)[0] || { id: "id-new" };
    return response(method === "POST" ? 201 : 200, [Object.assign({ photos: [], show_logo: false, display_order: null }, row, b, { updated_at: "2026-12-15T13:00:00Z" })]);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, sent, c, M: w.CPL_STORIES_TAB };
}
function click(m, sel) { const b = m.doc.querySelector(sel); if (b) b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); return !!b; }
function type(m, sel, v) {
  const el = m.doc.querySelector(sel); if (!el) return false;
  el.value = v; el.dispatchEvent(new m.w.Event("input", { bubbles: true })); el.dispatchEvent(new m.w.Event("change", { bubbles: true }));
  return true;
}
const asks = (m) => m.sent.filter((x) => SYNC.test(x.url));
const writes = (m) => m.sent.filter((x) => x.method !== "GET" && /rest\/v1\/cpl_stories/.test(x.url));
const line = (m) => m.doc.getElementById("cst-sync-said");
const SAID = "The public pages update in a few minutes.";
const errs = (m) => m.doc.querySelectorAll(".cst-msg.err, [role=alert]").length;

(async function () {
  const btn = (m) => m.doc.querySelector('[data-act="refresh"]');
  // ── 1, 2, 3 ──
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const b = btn(m), grp = b && b.closest('[role="group"]');
    check("1: ⭐ Refresh now is a word: a button with its label and no glyph", !!b && b.tagName === "BUTTON" && b.textContent === "Refresh now" && b.classList.contains("cst-w"), b && b.outerHTML);
    check("1: ⭐ it sits in a group named Public pages", !!grp && grp.getAttribute("aria-label") === "Public pages" && /Public pages/.test(grp.textContent));
    const hint = b && m.doc.getElementById(b.getAttribute("aria-describedby"));
    check("1: a line says what it runs", !!hint && /Stories sync/.test(hint.textContent) && /deploy/.test(hint.textContent), hint && hint.textContent);
    check("2: nothing is asked before a press", asks(m).length === 0);
    click(m, '[data-act="refresh"]');
    check("3: the word is off while the answer is awaited", btn(m).disabled === true && /Asking for a refresh/.test(line(m).textContent), line(m) && line(m).textContent);
    await settle();
    const a = asks(m);
    check("2: ⭐ one request, at once, with the team phrase and no body", a.length === 1 && a[0].at === 0 && a[0].method === "POST" &&
      a[0].headers["x-team-pass"] === "the-phrase" && a[0].body === undefined, JSON.stringify(a.map((x) => [x.at, x.method])));
    const l = line(m);
    check("2: ⭐ it says the refresh started, in a status line", !!l && /^Refresh started\./.test(l.textContent) && /deploys/.test(l.textContent) && l.getAttribute("role") === "status", l && l.textContent);
    check("3: the word is on again after the answer", btn(m).disabled === false);
    check("2: no error line", errs(m) === 0);
    await m.c.advance(10 * 60000);
    check("2: no more requests without another press", asks(m).length === 1);
  }
  {
    const m = load("#cpl-stories", { sync: [{ status: 200, body: { ok: true, queued: true, already: true, by: "team" } }] });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    check("3: a run already waiting says so", /already waiting to run/.test(line(m).textContent), line(m).textContent);
  }
  // ── 4. a press covers the ask a save owed ──
  {
    const m = load("#cpl-stories/story/corey");
    await m.M.activate(); await settle();
    type(m, "#cst-f-headline", "Corey's credit counted."); await m.c.advance(1500);
    click(m, '[data-act="save"]'); await settle();
    check("4: the save is in and nothing is asked yet", writes(m).length >= 1 && asks(m).length === 0);
    click(m, '[data-act="refresh"]'); await settle();
    check("4: the press asks at once", asks(m).length === 1);
    check("7: ⭐ with a story open the answer shows in the panel", !!line(m) && !!line(m).closest("#cst-panel") && /^Refresh started\./.test(line(m).textContent));
    await m.c.advance(5 * 60000);
    check("4: ⭐ the save's minute passes and no second request follows", asks(m).length === 1, String(asks(m).length));
  }
  // ── 5. too_soon ──
  {
    const m = load("#cpl-stories/story/corey", { sync: [{ status: 429, body: { ok: false, reason: "too_soon", retry_after_s: 90 } }, { status: 200, body: { ok: true, queued: true, already: false } }] });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    check("5: ⭐ too_soon says how long and keeps the word off", /starts in 90 seconds/.test(line(m).textContent) && btn(m).disabled === true, line(m).textContent);
    // A save inside the wait: its own minute must not cancel the promised start.
    type(m, "#cst-f-headline", "Another edit."); await m.c.advance(1500);
    click(m, '[data-act="save"]'); await settle();
    await m.c.advance(89000 - 1500);
    const before = asks(m).filter((x) => x.at === 90000).length;
    await m.c.advance(1000);
    // The save's own ask goes out on its minute, as ever; the promised start still goes out when the wait ends.
    check("5: ⭐ the refresh starts when the wait ends, though a save came in between", before === 0 && asks(m).filter((x) => x.at === 90000).length === 1, asks(m).map((x) => x.at).join(","));
    check("5: the word is on again", btn(m).disabled === false);
  }
  {
    const m = load("#cpl-stories", { sync: [{ status: 429, body: { ok: false, reason: "too_soon", retry_after_s: 30 } }] });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    await m.c.advance(30000);
    check("5: a second too_soon asks no more and says to press again", asks(m).length === 2 && /Press Refresh now again/.test(line(m).textContent) && btn(m).disabled === false, line(m).textContent);
    await m.c.advance(10 * 60000);
    check("5: and nothing loops", asks(m).length === 2);
  }
  // ── 6. failures are said ──
  for (const [name, ans, want] of [["404", { status: 404, body: "Not Found" }, /could not be started/], ["503", { status: 503, body: { ok: false, reason: "not_configured" } }, /could not be started/],
    ["a rejected fetch", "reject", /could not be started/], ["401", { status: 401, body: { ok: false, reason: "not_allowed" } }, /team phrase or a reviewer sign-in/]]) {
    const m = load("#cpl-stories", { sync: [ans] });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    const l = line(m);
    check("6: " + name + " is said plainly, and the word is on again", !!l && want.test(l.textContent) && btn(m).disabled === false, l && l.textContent);
    if (name === "404") check("6: a failure names the hourly sync", /hourly Stories sync/.test(l.textContent));
  }
  // ── 7. a reviewer ──
  {
    const m = load("#cpl-stories", { reviewer: true });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    const a = asks(m);
    check("7: a reviewer's press carries the reviewer's token", a.length === 1 && /^Bearer tok\.en\.x$/.test(a[0].headers.Authorization || a[0].headers.authorization || ""), a[0] && JSON.stringify(Object.keys(a[0].headers)));
  }
  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why == null ? "" : "  — " + String(why).slice(0, 400))); });
  console.log("cpl_stories_refresh_now.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
