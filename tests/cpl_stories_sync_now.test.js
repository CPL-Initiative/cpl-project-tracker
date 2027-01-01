// My CPL Stories: the manager asks for the Stories sync after a save (S815, 2026-12-15).
//
// Sam, 2026-12-15, in session: "I updated the mini story for Corey but it did not make it to the rotating stories on
// the public funding page. make sure that's all wired up so when a change is made on the cpl story manager, it's shown
// on the pages that use it." The sync (.github/workflows/stories-sync.yml) ran on an hourly schedule GitHub fired once
// in its first 21 hours, so a saved edit waited for a person to dispatch it. The manager now posts to the
// stories-sync-now Edge Function (tests/stories_sync_now.test.js guards the function).
//
// Guards, on a fake clock installed in the page so the minute passes at once:
//   1. ⭐ several saves (autosaves and Save) make ONE request, 60 seconds after the last of them, never before; it
//      carries the team phrase and no body;
//   2. ⭐ a failed save asks nothing; a new story asks nothing before its first Save, and one minute after it;
//   3. ⭐ Close after a save asks at once, and the minute's timer asks nothing more; Close with no save asks nothing;
//   4. ⭐ a dispatch or a run already waiting shows the one status line (role="status") in the panel, or above the list
//      once the panel is closed;
//   5. ⭐ a 404 (before the function is deployed), 401, 503 or a rejected fetch shows nothing and no error, and the
//      panel stays as it was;
//   6. a too_soon answer retries once after the seconds it names, and a second too_soon asks no more;
//   7. Publish, Hide and the Order view's Save the order ask too; a reviewer's ask carries the reviewer's token;
//   8. no new control and no glyph: the panel's buttons are the ones it had.
//
// Run: node tests/cpl_stories_sync_now.test.js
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
  // ── 1. one request, a minute after the last of several saves ──
  {
    const m = load("#cpl-stories/story/corey");
    await m.M.activate(); await settle();
    check("1: the panel opened on the saved story", !!m.doc.getElementById("cst-panel") && m.M._state.saved && m.M._state.saved.story_key === "corey");
    check("1: the wait is 60 seconds", m.M._syncMs === 60000, String(m.M._syncMs));
    type(m, "#cst-f-headline", "Corey's credit counted."); await m.c.advance(1500);
    type(m, "#cst-f-headline", "Corey's credit counted twice."); await m.c.advance(1500);
    await m.c.advance(20000);
    click(m, '[data-act="save"]'); await settle();
    const saveAt = m.c.now();
    check("1: three saves were made (two autosaves and Save)", writes(m).length === 3, String(writes(m).length));
    check("1: nothing is asked while the saves come", asks(m).length === 0);
    await m.c.advance(59000);
    check("1: ⭐ nothing is asked before a minute has passed since the last save", asks(m).length === 0, String(asks(m).length));
    await m.c.advance(1000);
    const a = asks(m);
    check("1: ⭐ exactly one request, 60 seconds after the last save", a.length === 1 && a[0].at === saveAt + 60000, a.map((x) => x.at - saveAt).join(","));
    check("1: ⭐ it posts with the team phrase and the public key, no Authorization and no body",
      a.length === 1 && a[0].method === "POST" && a[0].headers["x-team-pass"] === "the-phrase" && a[0].headers.apikey === m.w.CPL_API.key && !("Authorization" in a[0].headers) && a[0].body === undefined,
      a[0] && JSON.stringify({ m: a[0].method, h: Object.keys(a[0].headers), b: a[0].body }));
    check("1: it posts to the stories-sync-now function", a.length === 1 && a[0].url === "https://hvuwhnbuahrtptokpqfh.supabase.co/functions/v1/stories-sync-now", a[0] && a[0].url);
    // ── 4. the status line on a dispatch, in the panel ──
    const l = line(m);
    check("4: ⭐ a dispatch shows the one status line in the panel", !!l && l.textContent === SAID && l.getAttribute("role") === "status" && !!l.closest("#cst-panel"), l && l.outerHTML);
    check("4: only one such line", m.doc.querySelectorAll("#cst-sync-said").length === 1);
    await m.c.advance(10 * 60000);
    check("1: no more requests without another save", asks(m).length === 1, String(asks(m).length));
    // ── 8. no new control, no glyph ──
    const acts = Array.prototype.map.call(m.doc.querySelectorAll("#cst-panel [data-act]"), (b) => b.getAttribute("data-act"));
    check("8: no control asks for the sync (no new control)", !acts.some((x) => /sync/i.test(x)) && !m.doc.querySelector("#cst-panel button[data-sync]"), acts.join(","));
    check("8: the status line is plain words with no glyph", !!l && /^[A-Za-z .]+$/.test(l.textContent));
  }
  // ── 4. already: the same line ──
  {
    const m = load("#cpl-stories/story/corey", { sync: [{ status: 200, body: { ok: true, queued: true, already: true, run_url: "https://github.com/x" } }] });
    await m.M.activate(); await settle();
    click(m, '[data-act="save"]'); await settle();
    await m.c.advance(60000);
    check("4: ⭐ a run already waiting shows the same line", asks(m).length === 1 && line(m) && line(m).textContent === SAID, line(m) && line(m).textContent);
  }
  // ── 2. a failed save, and a new story ──
  {
    const m = load("#cpl-stories/story/corey", { refuse: true });
    await m.M.activate(); await settle();
    type(m, "#cst-f-headline", "Words that do not save."); await m.c.advance(1500);
    click(m, '[data-act="save"]'); await settle();
    await m.c.advance(5 * 60000);
    check("2: the saves were tried and failed", writes(m).length >= 2 && m.M._state.msgErr === true, String(writes(m).length));
    check("2: ⭐ a failed save asks for no sync", asks(m).length === 0, String(asks(m).length));
    click(m, '[data-act="close"]'); await settle();
    check("2: closing after only failed saves asks nothing", asks(m).length === 0);
  }
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    click(m, '[data-act="add"]'); click(m, '[data-act="new"]');
    type(m, "#cst-f-display_name", "Jordan E.");
    type(m, "#cst-f-headline", "A new one.");
    await m.c.advance(5 * 60000);
    check("2: ⭐ a new story asks nothing before its first Save", writes(m).length === 0 && asks(m).length === 0, writes(m).length + "/" + asks(m).length);
    click(m, '[data-act="save"]'); await settle();
    check("2: its first Save writes the row", writes(m).length === 1 && writes(m)[0].method === "POST");
    await m.c.advance(60000);
    check("2: one ask a minute after its first Save", asks(m).length === 1, String(asks(m).length));
  }
  // ── 3. Close ──
  {
    const m = load("#cpl-stories/story/corey");
    await m.M.activate(); await settle();
    click(m, '[data-act="save"]'); await settle();
    await m.c.advance(5000);
    const at = m.c.now();
    click(m, '[data-act="close"]'); await settle();
    const a = asks(m);
    check("3: ⭐ Close after a save asks at once", a.length === 1 && a[0].at === at, a.map((x) => x.at).join(","));
    check("4: ⭐ with the panel closed the line shows above the list", !m.doc.getElementById("cst-panel") && line(m) && line(m).textContent === SAID && line(m).getAttribute("role") === "status");
    await m.c.advance(5 * 60000);
    check("3: ⭐ the minute's timer asks nothing more", asks(m).length === 1, String(asks(m).length));
  }
  {
    const m = load("#cpl-stories/story/corey");
    await m.M.activate(); await settle();
    click(m, '[data-act="close"]'); await settle();
    await m.c.advance(5 * 60000);
    check("3: Close with no save asks nothing", asks(m).length === 0, String(asks(m).length));
  }
  // ── 5. every other answer: nothing shown, nothing changed ──
  for (const [label, a] of [["404 before the deploy", { status: 404, body: "Function not found" }], ["401", { status: 401, body: { ok: false, reason: "not_allowed" } }],
    ["503", { status: 503, body: { ok: false, reason: "not_configured" } }], ["a 502", { status: 502, body: { ok: false, reason: "queue_unread" } }], ["a rejected fetch", "reject"]]) {
    const m = load("#cpl-stories/story/corey", { sync: [a] });
    await m.M.activate(); await settle();
    click(m, '[data-act="save"]'); await settle();
    const before = m.doc.getElementById("cst-panel").innerHTML, msg = m.M._state.msg;
    let threw = null;
    try { await m.c.advance(60000); } catch (e) { threw = e; }
    check("5: ⭐ " + label + ": the ask was made once", asks(m).length === 1, String(asks(m).length));
    check("5: ⭐ " + label + ": nothing is shown and no error", !line(m) && errs(m) === 0 && !threw && m.M._state.msg === msg && !m.M._state.msgErr, String(threw || m.M._state.msg));
    check("5: " + label + ": the panel is as it was", m.doc.getElementById("cst-panel").innerHTML === before);
    await m.c.advance(10 * 60000);
    check("5: " + label + ": no retry", asks(m).length === 1, String(asks(m).length));
  }
  // ── 6. too_soon retries once ──
  {
    const m = load("#cpl-stories/story/corey", { sync: [{ status: 429, body: { ok: false, reason: "too_soon", retry_after_s: 30 } }, { status: 200, body: { ok: true, queued: true, already: false } }] });
    await m.M.activate(); await settle();
    click(m, '[data-act="save"]'); await settle();
    await m.c.advance(60000);
    const t0 = m.c.now();
    check("6: the first ask answers too_soon and shows nothing", asks(m).length === 1 && !line(m));
    await m.c.advance(29000);
    check("6: no retry before the seconds it names", asks(m).length === 1, String(asks(m).length));
    await m.c.advance(1000);
    const a = asks(m);
    check("6: ⭐ one retry after the seconds it names", a.length === 2 && a[1].at === t0 + 30000, a.map((x) => x.at - t0).join(","));
    check("6: the retry's dispatch shows the line", line(m) && line(m).textContent === SAID);
  }
  {
    const m = load("#cpl-stories/story/corey", { sync: [{ status: 429, body: { ok: false, reason: "too_soon", retry_after_s: 30 } }] });
    await m.M.activate(); await settle();
    click(m, '[data-act="save"]'); await settle();
    await m.c.advance(60000 + 30000);
    await m.c.advance(10 * 60000);
    check("6: ⭐ a second too_soon asks no more (one retry only)", asks(m).length === 2 && !line(m) && errs(m) === 0, String(asks(m).length));
  }
  // ── 7. Publish, Hide, Save the order, a reviewer ──
  for (const act of ["publish", "hide"]) {
    const m = load("#cpl-stories/story/amy");
    await m.M.activate(); await settle();
    click(m, '[data-act="' + act + '"]'); await settle();
    await m.c.advance(60000);
    check("7: " + act + " asks for the sync", writes(m).length === 1 && asks(m).length === 1, writes(m).length + "/" + asks(m).length);
  }
  {
    const m = load("#cpl-stories/order");
    await m.M.activate(); await settle();
    const down = m.doc.querySelector('[id^="cst-ord-down-"]:not([disabled])');
    if (down) down.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true }));
    await settle();
    click(m, '[data-act="ordersave"]'); await settle();
    check("7: Save the order wrote the places", writes(m).length >= 1, String(writes(m).length));
    await m.c.advance(60000);
    check("7: ⭐ Save the order asks once", asks(m).length === 1, String(asks(m).length));
    check("7: with no panel open the line shows above the order", line(m) && line(m).textContent === SAID);
  }
  {
    const m = load("#cpl-stories/story/corey", { reviewer: true });
    await m.M.activate(); await settle();
    click(m, '[data-act="save"]'); await settle();
    await m.c.advance(60000);
    const a = asks(m);
    check("7: a reviewer's ask carries the reviewer's token and no phrase",
      a.length === 1 && a[0].headers.Authorization === "Bearer tok.en.x" && !("x-team-pass" in a[0].headers) && a[0].body === undefined);
  }
  // ── the page starts a run only through the function, and holds no GitHub key ──
  // Since 2026-12-18 the Refresh now popup reads the runs' status from GitHub's public API (no key, GETs only), so the
  // guard is narrowed to what it protects: no dispatch from the page, no token, no Authorization sent to GitHub.
  const ghFetch = SRC.slice(SRC.indexOf("var GH_RUNS"), SRC.indexOf("function refreshPhase("));
  check("the page starts runs only through the function, with no GitHub key or dispatch of its own",
    /functions\/v1\/stories-sync-now/.test(SRC) && !/DISPATCH_TOKEN|\/dispatches|workflow_dispatch/.test(SRC) &&
    /api\.github\.com/.test(ghFetch) && !/Authorization|method:\s*"POST"/.test(ghFetch));

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + name + (ok || why === undefined ? "" : "  -- " + why)); if (!ok) fail++; }
  console.log("cpl_stories_sync_now.test.js: " + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
