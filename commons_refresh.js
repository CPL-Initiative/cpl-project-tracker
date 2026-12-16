// commons_refresh.js — the CPL Commons Refresh button (COBIx's seven-PR note, item 2, 2026-12-06).
//
// The ruled spec, in short: first, in the browser, re-run every live overlay the Commons already knows (the rulings,
// the held titles, the doubt list and what is owed, the Subjects card's live figures, the hand-over summary, and the
// credit-recommendation decisions when signed in) and redraw every card, goal line and the Priority List. Then, for a
// signed-in reviewer, dispatch the Commons rebuild (.github/workflows/commons-data-main.yml, item 1) through the
// worker's POST /trigger with { "workflow": "commons-data-main.yml" }, never the full MAP dashboard. The worker checks
// the reviewer's JWT (rpc/is_allowed_reviewer); the page holds no secret, no team phrase opens it, and no GitHub
// token reaches the browser. The page polls the worker's reviewer-gated GET /trigger/status until the run finishes,
// then reads the public files again past every cache and draws the page from them.
//
// THE GAP CENSUS (Sam, 2026-12-16: "Rerun the gap census after the load and wire it into Refresh everything"). A
// dispatched rebuild runs the gap census on main first and waits for it (commons-data-main.yml), so a Refresh after a
// program load shows the load. The run takes about 20 minutes, inside this page's 30-minute poll.
//
// "Last rebuilt <time> PT" is the newest of four stamps: commons_data.json and commons.json written_at,
// exhibits_review.json written_at and priority_items.json generated_at.
//
// SIGNED OUT, the button does the live overlays and says to sign in as a reviewer to rebuild the committed figures;
// it sends no request that can only be refused.
//
// THE WORKER UPDATE. The worker that answers /trigger/status and the workflow body is deployed by hand in Cloudflare
// after the PR merges. Until then the old worker answers GET /trigger/status with 405, and the page says the rebuild
// is not available yet; it never posts to the old worker, which would ignore the body and start the full dashboard.
// A dispatch answer that does not name commons-data-main.yml is never shown as a rebuild.
//
// commons_front.js draws the button in the page header and hands in the overlays and the redraw; this file holds the
// click. What a click learns lasts the visit (STATE), never stored.
(function () {
  var root = (typeof window !== "undefined") ? window : globalThis;
  var WORKFLOW = "commons-data-main.yml";
  var PROXY = "https://cpl-proxy.slee-548.workers.dev";
  var TRIGGER_URL = PROXY + "/trigger";
  var STATUS_URL = PROXY + "/trigger/status?workflow=" + WORKFLOW;
  var STAMPS = [
    ["kb/status/commons_data.json", "written_at"],
    ["kb/status/commons.json", "written_at"],
    ["kb/exhibits_review.json", "written_at"],
    ["kb/status/priority_items.json", "generated_at"]
  ];
  var TIMING = { poll: 15000, pollMax: 30 * 60000, publish: 20000, publishMax: 6 * 60000, lostAfter: 3, slack: 60000 };
  var WORDS = {
    reading: "Reading the live figures again.",
    signIn: "Sign in as a reviewer to rebuild the committed figures.",
    oldProxy: "A rebuild from this page needs the updated COBI proxy, which is not deployed yet. The live figures above are current; the committed figures rebuild on their daily schedule.",
    wrongRun: "The COBI proxy did not confirm the Commons rebuild, so this page is not tracking a rebuild. The committed figures rebuild on their daily schedule.",
    notReviewer: "Your sign-in is not on the reviewer list, so the committed figures were not rebuilt.",
    lost: "This page lost track of the rebuild. The committed figures will show here once it finishes; reload the tab later to see them.",
    timeout: "The rebuild is still running after 30 minutes. Reload the tab later to see the committed figures.",
    unchanged: "The rebuild finished with nothing new to publish, or the site has not published it yet. Reload the tab in a few minutes to check."
  };
  var STATE = { busy: false, note: "", newest: null, btn: null, msg: null, stamp: null };

  function parse(t) { var n = Date.parse(t || ""); return isNaN(n) ? null : n; }
  // The newest of the stamps given, as the ISO string that held it; null when none parses.
  function newest(list) {
    var best = null, at = null;
    (list || []).forEach(function (t) { var n = parse(t); if (n != null && (at == null || n > at)) { at = n; best = t; } });
    return best;
  }
  function pt(iso) {
    var n = parse(iso);
    if (n == null) return "";
    try {
      return new Date(n).toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " PT";
    } catch (e) { return new Date(n).toISOString().slice(0, 16).replace("T", " ") + " UTC"; }
  }

  function fetcher(ctx) { return (ctx && ctx.fetch) || function (u, i) { return root.fetch(u, i); }; }
  function wait(ctx, ms) { var st = (ctx && ctx.setTimeout) || root.setTimeout; return new Promise(function (res) { st(res, ms); }); }
  function now(ctx) { return (ctx && ctx.now) ? ctx.now() : Date.now(); }

  // The four stamps. bust: a value for ?v= and no-store, past the browser's and the site's caches.
  function readStamps(ctx, bust) {
    var doFetch = fetcher(ctx);
    return Promise.all(STAMPS.map(function (s) {
      var url = bust ? s[0] + "?v=" + encodeURIComponent(bust) : s[0];
      return Promise.resolve().then(function () { return doFetch(url, { cache: bust ? "no-store" : "no-cache" }); })
        .then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (d) { return d && typeof d[s[1]] === "string" ? d[s[1]] : null; }, function () { return null; });
    })).then(function (each) {
      var by = {};
      STAMPS.forEach(function (s, i) { by[s[0]] = each[i]; });
      return { each: by, newest: newest(each) };
    });
  }
  // After a rebuild is seen: read each plain URL again past the browser cache, so the page's own reads get the new files.
  function refreshCache(ctx) {
    var doFetch = fetcher(ctx);
    return Promise.all(STAMPS.map(function (s) {
      return Promise.resolve().then(function () { return doFetch(s[0], { cache: "reload" }); }).then(null, function () { return null; });
    }));
  }

  // The reviewer's bearer, after the keeper renews it; null when signed out or the session has lapsed.
  function bearer() {
    var S = root.CPL_SESSION;
    if (!S || typeof S.get !== "function") return Promise.resolve(null);
    var go = typeof S.ensureFresh === "function" ? Promise.resolve().then(function () { return S.ensureFresh(); }).then(null, function () { return null; }) : Promise.resolve(null);
    return go.then(function () {
      var s = S.get();
      if (!s || !s.access_token) return null;
      if (typeof S.isFresh === "function" && !S.isFresh(s)) return null;
      return s.access_token;
    });
  }

  function answer(r) {
    return Promise.resolve(r && typeof r.json === "function" ? r.json() : null).then(null, function () { return null; })
      .then(function (d) { return { status: r ? r.status : 0, ok: !!(r && r.ok), data: d || {} }; });
  }
  function call(ctx, url, init) {
    return Promise.resolve().then(function () { return fetcher(ctx)(url, init); }).then(answer, function (e) { return { status: 0, ok: false, data: { error: String(e && e.message || e) } }; });
  }
  // An answer the old worker gives (no status route, no workflow body), or an unknown-workflow refusal.
  function oldProxy(res) { return res.status === 404 || res.status === 405 || (res.status === 400 && res.data && res.data.code === "unknown-workflow"); }
  function refusal(res) {
    if (oldProxy(res)) return ["old-proxy", WORDS.oldProxy];
    if (res.status === 401 || res.status === 403) return ["not-reviewer", WORDS.notReviewer];
    var why = res.data && res.data.error ? (res.data.error.message || res.data.error) : "";
    return ["error", (res.status ? "The COBI proxy answered " + res.status : "The COBI proxy could not be reached") + (why ? " (" + why + ")" : "") + ", so the committed figures were not rebuilt."];
  }

  function say(ctx, text) { STATE.note = text; if (ctx && ctx.say) ctx.say(text); paint(); }
  function paint() {
    if (STATE.msg) STATE.msg.textContent = STATE.note;
    if (STATE.stamp) STATE.stamp.textContent = STATE.newest ? "Last rebuilt " + pt(STATE.newest) + "." : "Last rebuilt: TBA.";
    if (STATE.btn) {
      STATE.btn.disabled = STATE.busy;
      STATE.btn.setAttribute("aria-busy", STATE.busy ? "true" : "false");
    }
  }

  // Watch a run that began at `since` until it finishes, then wait for the site to publish newer files.
  function watch(ctx, tok, since, before) {
    var started = now(ctx), misses = 0, from = parse(since);
    function done(d) {
      var L = d && d.latest;
      if (!L || d.active) return null;
      var at = parse(L.created_at);
      if (L.status !== "completed" || at == null || (from != null && at < from - TIMING.slack)) return null;
      return L;
    }
    function tick() {
      if (now(ctx) - started > TIMING.pollMax) return Promise.resolve(["timeout", WORDS.timeout]);
      return wait(ctx, TIMING.poll).then(function () {
        return call(ctx, STATUS_URL, { method: "GET", headers: { Authorization: "Bearer " + tok } });
      }).then(function (res) {
        if (!res.ok) { misses += 1; return misses >= TIMING.lostAfter ? ["lost", WORDS.lost] : tick(); }
        misses = 0;
        var L = done(res.data);
        if (!L) return tick();
        if (L.conclusion !== "success") return ["failed", "The rebuild ended without success (" + (L.conclusion || "no conclusion") + "), so the committed figures did not change."];
        return published(ctx, before);
      });
    }
    return tick();
  }
  function published(ctx, before) {
    var started = now(ctx), was = parse(before);
    function look() {
      return readStamps(ctx, String(now(ctx))).then(function (S) {
        var n = parse(S.newest);
        if (n != null && (was == null || n > was)) {
          STATE.newest = S.newest;
          return refreshCache(ctx).then(function () {
            return Promise.resolve(ctx.onRebuilt ? ctx.onRebuilt(S) : null).then(null, function () { return null; });
          }).then(function () { return ["done", "Rebuilt. The committed figures were read again."]; });
        }
        if (now(ctx) - started > TIMING.publishMax) return ["unchanged", WORDS.unchanged];
        return wait(ctx, TIMING.publish).then(look);
      });
    }
    return look();
  }

  // One click. ctx: overlays() (re-runs the live reads and redraws; a promise), onRebuilt(stamps), say(text), and for
  // tests fetch, setTimeout and now. Resolves to the outcome word: signed-out, old-proxy, wrong-run, not-reviewer,
  // error, failed, lost, timeout, unchanged, done, or busy.
  function run(ctx) {
    ctx = ctx || {};
    if (STATE.busy) return Promise.resolve("busy");
    STATE.busy = true;
    say(ctx, WORDS.reading);
    var before = STATE.newest, liveNote = "";
    return Promise.resolve().then(function () { return ctx.overlays ? ctx.overlays() : null; }).then(function () {
      liveNote = "Live figures read again at " + pt(new Date(now(ctx)).toISOString()) + ".";
    }, function (e) {
      liveNote = "A live read failed (" + (e && e.message ? e.message : e) + "); the figures show the last read.";
    }).then(function () { return bearer(); }).then(function (tok) {
      if (!tok) return ["signed-out", liveNote + " " + WORDS.signIn];
      say(ctx, liveNote + " Checking for a rebuild already running.");
      return call(ctx, STATUS_URL, { method: "GET", headers: { Authorization: "Bearer " + tok } }).then(function (st) {
        if (!st.ok) return refusal(st);
        if (st.data && st.data.active) {
          say(ctx, liveNote + " A rebuild is already running (started " + pt(st.data.active.created_at) + "). This page shows the committed figures when it finishes.");
          return watch(ctx, tok, st.data.active.created_at, before).then(function (o) { return o[0] === "done" ? ["done", "Rebuilt by the run already going. The committed figures were read again."] : o; });
        }
        return call(ctx, TRIGGER_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok },
          body: JSON.stringify({ workflow: WORKFLOW }) }).then(function (res) {
          if (!res.ok) return refusal(res);
          if (!res.data.success || res.data.workflow !== WORKFLOW) return ["wrong-run", WORDS.wrongRun];
          var since = res.data.since || (res.data.run && res.data.run.created_at) || new Date(now(ctx)).toISOString();
          say(ctx, liveNote + (res.data.already_running
            ? " A rebuild is already running (started " + pt(since) + "); no second run was started. This page shows the committed figures when it finishes."
            : " Rebuilding the committed figures on GitHub, started " + pt(since) + "; it reads the program records again first (the gap census), so it takes about 20 minutes. This page shows them when it finishes."));
          return watch(ctx, tok, since, before);
        });
      });
    }).then(function (o) {
      STATE.busy = false;
      say(ctx, o[1]);
      return o[0];
    }, function (e) {
      STATE.busy = false;
      say(ctx, "The refresh stopped (" + (e && e.message ? e.message : e) + ").");
      return "error";
    });
  }

  // Draw the control into the header: the button, then a status line with the last-rebuilt stamp and the message.
  // Returns the line. hooks: overlays, onRebuilt; fetch for tests.
  function mount(btn, line, hooks) {
    hooks = hooks || {};
    STATE.btn = btn; STATE.msg = line.querySelector("[data-refresh-msg]"); STATE.stamp = line.querySelector("[data-refresh-stamp]");
    btn.addEventListener("click", function () { run(hooks); });
    paint();
    return readStamps(hooks).then(function (S) {
      var n = parse(S.newest), had = parse(STATE.newest);
      if (n != null && (had == null || n > had)) STATE.newest = S.newest;
      paint();
      return S;
    });
  }

  root.CPL_COMMONS_REFRESH = { run: run, mount: mount, readStamps: readStamps, newest: newest, pt: pt, STAMPS: STAMPS, WORKFLOW: WORKFLOW,
    TRIGGER_URL: TRIGGER_URL, STATUS_URL: STATUS_URL, TIMING: TIMING, WORDS: WORDS, STATE: STATE };
})();
