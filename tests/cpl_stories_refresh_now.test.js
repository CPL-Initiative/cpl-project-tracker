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
//   7. with a story open the answer shows in the panel; a reviewer's press carries the reviewer's token;
//   8. ⭐ the progress popup (Sam, 2026-12-18: "popup progress bar that disappears when the process has completed
//      successfully"): a started refresh opens one fixed popup with a progressbar, the word stays off while it runs,
//      it follows the Stories sync and then the deploy from GitHub's public API, and it closes itself when the deploy
//      succeeds, or when the sync succeeds with no deploy after it; a failed run keeps it up with the run's link; when
//      GitHub cannot be read it runs on time and closes at five minutes; Hide closes it.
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
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  const c = clock(w);
  const T0 = Date.parse("2026-12-18T15:00:00Z");
  w.Date.now = () => T0 + c.now();
  const iso = (ms) => new Date(T0 + ms).toISOString();
  const gh = opts.gh || (() => ({ sync: null, pages: null }));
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
    if (/api\.github\.com/.test(url)) {
      const t = c.now(), g = gh(t);
      if (g === "down") return response(403, { message: "rate limited" });
      const r = /stories-sync\.yml/.test(url) ? g.sync : g.pages;
      const runs = r ? [{ status: r.status, conclusion: r.conclusion || null, html_url: "https://github.com/run/" + (r.id || 1),
        created_at: iso(r.at), run_started_at: iso(r.at), updated_at: iso(r.end != null && t >= r.end ? r.end : t) }] : [];
      runs.push({ status: "completed", conclusion: "success", html_url: "https://github.com/run/old", created_at: iso(-3600000), run_started_at: iso(-3600000) });
      return response(200, { workflow_runs: runs });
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
const pop = (m) => m.doc.getElementById("cst-refresh-pop");
const ghAsks = (m) => m.sent.filter((x) => /api\.github\.com/.test(x.url));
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
    const p = pop(m);
    check("2: ⭐ a started refresh opens the progress popup, a status with a progressbar", !!p && p.parentNode === m.doc.body && p.getAttribute("role") === "status" &&
      !!p.querySelector('[role="progressbar"][aria-valuemin="0"][aria-valuemax="100"]') && /Starting the Stories sync/.test(p.textContent) && !line(m), p && p.textContent);
    check("8: ⭐ the word stays off while the popup runs", btn(m).disabled === true);
    check("2: no error line", errs(m) === 0);
    await m.c.advance(16 * 60000);
    check("2: no more requests without another press", asks(m).length === 1);
    check("8: with no run seen, the popup gives up at fifteen minutes and the word is on again", !pop(m) && btn(m).disabled === false);
  }
  {
    const m = load("#cpl-stories", { sync: [{ status: 200, body: { ok: true, queued: true, already: true, by: "team" } }] });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    check("3: a run already waiting opens the same popup", !!pop(m) && /Stories sync/.test(pop(m).textContent));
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
    check("7: ⭐ with a story open the popup shows over the panel, outside it", !!pop(m) && !pop(m).closest("#cst-panel"));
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
    check("5: the popup follows the refresh once it starts", !!pop(m));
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
  // ── 8. the popup follows the runs and closes itself ──
  {
    // sync starts at 20s and succeeds at 100s; the deploy starts at 110s and succeeds at 280s.
    const m = load("#cpl-stories", { gh: (t) => ({
      sync: t < 20000 ? null : { at: 20000, status: t < 100000 ? "in_progress" : "completed", conclusion: t < 100000 ? null : "success", id: 7 },
      pages: t < 110000 ? null : { at: 110000, status: t < 280000 ? "in_progress" : "completed", conclusion: t < 280000 ? null : "success", id: 8 } }) });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    await m.c.advance(45000);
    const v1 = Number(pop(m).querySelector('[role="progressbar"]').getAttribute("aria-valuenow"));
    check("8: ⭐ while the sync runs the popup says so", /Running the Stories sync/.test(pop(m).textContent) && v1 > 3 && v1 <= 38, pop(m).textContent);
    await m.c.advance(90000);
    const v2 = Number(pop(m).querySelector('[role="progressbar"]').getAttribute("aria-valuenow"));
    check("8: ⭐ after the sync succeeds it follows the deploy, further along", /Deploying the public pages/.test(pop(m).textContent) && v2 > v1, pop(m).textContent);
    check("8: it reads GitHub no more than every twenty seconds", ghAsks(m).length <= 9, String(ghAsks(m).length));
    await m.c.advance(170000);
    check("8: ⭐ it closes itself when the deploy succeeds, and the word is on again", !pop(m) && btn(m).disabled === false);
    const n = ghAsks(m).length; await m.c.advance(10 * 60000);
    check("8: and reads GitHub no more after", ghAsks(m).length === n);
  }
  {
    // COBIx on #5045: a two-minute sync, then the deploy listed 10 s after the sync ends. The bar must not jump, and the
    // popup must not close on the first deploy read for want of a pages run.
    const m = load("#cpl-stories", { gh: (t) => ({
      // The sync runs 134 s and ends at 135 s; the page's 140 s read sees it done; GitHub lists the deploy at 145 s, 10 s
      // after the sync ends and after that read, so the first deploy read finds none (the old code closed here).
      sync: { at: 1000, end: 135000, status: t < 135000 ? "in_progress" : "completed", conclusion: t < 135000 ? null : "success", id: 11 },
      pages: t < 145000 ? null : { at: 145000, status: t < 300000 ? "in_progress" : "completed", conclusion: t < 300000 ? null : "success", id: 12 } }) });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    await m.c.advance(145000);
    const p1 = pop(m), v1 = p1 && Number(p1.querySelector('[role="progressbar"]').getAttribute("aria-valuenow"));
    check("8: ⭐ a two-minute sync: the deploy step opens near the start of its share, not at the end", !!p1 && /Deploying/.test(p1.textContent) && v1 >= 40 && v1 < 50 && /about 3 minutes left/.test(p1.textContent), p1 && p1.textContent);
    await m.c.advance(15000);
    check("8: ⭐ it stays open while GitHub has not yet listed the deploy", !!pop(m), "closed early");
    await m.c.advance(150000);
    check("8: and closes when that deploy succeeds", !pop(m) && btn(m).disabled === false);
  }
  {
    // a sync with nothing to commit starts no deploy: the popup closes ninety seconds after the sync started.
    const m = load("#cpl-stories", { gh: (t) => ({ sync: t < 10000 ? null : { at: 10000, status: t < 40000 ? "in_progress" : "completed", conclusion: t < 40000 ? null : "success" }, pages: null }) });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    await m.c.advance(60000);
    check("8: a sync with no deploy still shows the deploy step for a while", !!pop(m));
    await m.c.advance(90000);
    check("8: ⭐ and then closes, as nothing is left to deploy", !pop(m) && btn(m).disabled === false);
  }
  {
    const m = load("#cpl-stories", { gh: (t) => ({ sync: { at: 5000, status: t < 60000 ? "in_progress" : "completed", conclusion: t < 60000 ? null : "failure", id: 9 }, pages: null }) });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    await m.c.advance(5 * 60000);
    const a = pop(m) && pop(m).querySelector("a");
    check("8: ⭐ a failed sync keeps the popup up, says so and links the run", !!pop(m) && /did not finish/.test(pop(m).textContent) && /hourly Stories sync/.test(pop(m).textContent) &&
      !!a && a.getAttribute("href") === "https://github.com/run/9" && btn(m).disabled === false, pop(m) && pop(m).textContent);
    click(m, '[data-pop="hide"]');
    check("8: Hide closes it", !pop(m));
  }
  {
    const m = load("#cpl-stories", { gh: () => "down" });
    await m.M.activate(); await settle();
    click(m, '[data-act="refresh"]'); await settle();
    await m.c.advance(60000);
    check("8: GitHub unreadable: the bar runs on time and says it is an estimate", !!pop(m) && /estimated/.test(pop(m).textContent), pop(m) && pop(m).textContent);
    const n = ghAsks(m).length;
    await m.c.advance(250000);
    check("8: ⭐ and closes at five minutes, with no more reads of GitHub", !pop(m) && ghAsks(m).length === n && btn(m).disabled === false, String(ghAsks(m).length - n));
  }
  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why == null ? "" : "  — " + String(why).slice(0, 400))); });
  console.log("cpl_stories_refresh_now.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
