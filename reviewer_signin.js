/*
 * COBI — shared reviewer (magic-link) sign-in  ·  window.CPL_REVIEWER_SIGNIN
 *
 * Sam, 2026-08-14: "I tried using the magic link login on RACI tab but it only
 * has the team phrase input now, so I can't edit the new Admin tab." Then:
 * "Might be better to keep the Admin log in link in the About drop down on
 * COBI … Since Admin supersedes RACI."
 *
 * THE DEFECT THIS CLOSES. raci.js's renderAuth() offers ONLY the phrase box
 * when signed out; its signIn() had been left behind with no caller at all.
 * Meanwhile admin.js told anyone who landed there signed-out to "Sign in with
 * a magic link on the Team & RACI tab, then re-open this tab" — an instruction
 * that could not be followed, on a tab that is reviewer-ONLY, so the team
 * phrase could never have opened it either. That is exactly the bounce
 * team_phrase_header.js was written to end ("each rendered 'sign in on the
 * Team & RACI tab … and re-open this tab'"), one credential along: SkyFund
 * fixed it for the PHRASE and the magic link kept the bug.
 *
 * WHY ABOUT AND NOT THE MASTHEAD LOCK. The 🔒 control is SITE-SCOPED — it
 * re-labels Team ⇄ GR ⇄ Finance as you switch sites, because a site phrase
 * opens that site's exclusive tabs. A reviewer sign-in is a PERSONAL identity
 * and is not site-scoped in any way; hanging it inside the site control would
 * imply a scoping the database does not enforce, which is the precise error
 * that module's own docstring warns against. About is global, always on
 * screen, and already the home for account-shaped meta actions.
 *
 * ONE IMPLEMENTATION, TWO MOUNT POINTS. mountInto() is called by the About
 * panel (here, at init) and by admin.js on its signed-out screen, so a
 * reviewer who lands on Admin signs in WHERE THEY ARE. A second copy of a
 * sign-in box is a second thing that can drift.
 *
 * SIGNED IN IS NOT THE SAME AS REVIEWER. The OTP endpoint mints a session for
 * any address (create_user:true); whether it can read anything is decided by
 * RLS (is_allowed_reviewer()). So this control reports "Signed in as X" and
 * never claims the reviewer role — admin.js / team_phrases.js render the
 * distinct "signed in, but not a reviewer" state from what the DATABASE says.
 *
 * STATIC — NOT a daily-cron artifact. Runtime-injected (the
 * team_phrase_header.js / cobi_orgs.js pattern) so the generator's regen of
 * the About panel's PROJ-INFO block can never strand it, and so no markup
 * needs mirroring across both HTMLs; only the <script> tag is mirrored
 * (Rule 4). Tests: tests/reviewer_signin.test.js
 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  // Public anon key — the same one committed across the dashboard JS.
  var SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
  var SESSION_KEY = "cpl_sb";
  var RETURN_KEY = "cpl_sb_return_tab";

  // Per-mount state lives on the mount record, not in the DOM: render()
  // rewrites the block, and it is re-entered from tab activation and from the
  // sign-in result. Left in the DOM, a re-render arriving mid-typing swallows
  // the half-typed address and the error line with it — the failure
  // team_phrase_header.js hit and documented.
  var mounts = [];

  /* ── the pending code (Sam's live test, 2026-12-11) ───────────────────────────────────────────────────────────
   * The code box once lived only on the mount record. A tab that re-renders builds a new host element (admin.js,
   * commons.js, exhibits.js rebuild their panes), mountInto() then makes a fresh record with no codeFor, and the
   * old one is pruned: the box vanished between a failed try and the next. The address the code went to and the
   * time it was sent now sit in this browser tab's sessionStorage, so every render and every mount reads them.
   * Only the address and the time, never the code or a token. Cleared on sign-in, on "Use a different email",
   * and after PENDING_TTL_MS. A pending sign-in, not a remembered filter: it ends with the tab. */
  var PENDING_KEY = "cpl_rsi_code_for";
  var PENDING_TTL_MS = 15 * 60 * 1000;
  var pendingMem = null;   // the same record when this browser refuses sessionStorage
  function pendingClear() {
    pendingMem = null;
    try { sessionStorage.removeItem(PENDING_KEY); } catch (e) { /* ignore */ }
  }
  function pendingWrite(email) {
    var rec = { email: String(email || "").trim(), at: Date.now() };
    if (!rec.email) { pendingClear(); return; }
    pendingMem = rec;
    try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(rec)); } catch (e) { /* the memory copy stands */ }
  }
  function pendingRead() {
    var p = pendingMem;
    try { var raw = sessionStorage.getItem(PENDING_KEY); p = raw ? JSON.parse(raw) : null; } catch (e) { /* memory copy */ }
    if (!p) return null;
    var age = Date.now() - p.at;
    if (typeof p.email !== "string" || !p.email || typeof p.at !== "number" || !(age >= 0 && age < PENDING_TTL_MS)) {
      pendingClear();
      return null;
    }
    return p;
  }

  function isValidJwt(t) {
    return typeof t === "string" && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t);
  }
  // Same acceptance rule as unified_courses.js / raci.js: a session that is
  // still fresh OR carries a refresh_token (those self-heal on next use).
  // Anything else is dropped so the UI shows "Sign in" rather than pretending.
  function getSession() {
    try {
      var s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      if (s && isValidJwt(s.access_token) && (s.refresh_token || !s.exp || s.exp > Date.now())) return s;
    } catch (e) { /* fall through */ }
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    return null;
  }

  function currentTab() {
    try {
      var t = window.CPL_TABS;
      if (t && typeof t.current === "function") return t.current() || null;
    } catch (e) { /* ignore */ }
    return null;
  }

  // Send the one-time link. The callback lands back on the page root, where
  // cpl_session.js consumeAuthHash() mints cpl_sb and routes to whatever
  // sits in cpl_sb_return_tab — so stash the tab the person is ON (the keeper
  // keeps the whole address when it sits inside that tab), and they come back
  // to that view instead of to some other tab's idea of home.
  function sendLink(email, returnTab) {
    // ⚠ sessionStorage is PER BROWSER TAB and the magic link lands in a NEW one,
    // so a stash written here could never be seen where it is read — every
    // sign-in fell back to the reader's default (Sam, 2026-08-25). The keeper
    // writes the shared copy; the local one stays for the same-tab flow.
    var back = returnTab || currentTab() || "dashboard";
    if (window.CPL_SESSION && CPL_SESSION.stashReturnTab) CPL_SESSION.stashReturnTab(back);
    else try { sessionStorage.setItem(RETURN_KEY, back); } catch (e) { /* ignore */ }
    // The link carries the address too, for a link opened in another browser or a private tab (cpl_session.js).
    var addr = window.CPL_SESSION && CPL_SESSION.returnAddress ? CPL_SESSION.returnAddress(back) : "";
    var redirect = encodeURIComponent(location.origin + location.pathname + (addr ? "?cpl_return=" + encodeURIComponent(addr) : ""));
    return fetch(SUPABASE_URL + "/auth/v1/otp?redirect_to=" + redirect, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, create_user: true })
    });
  }

  /* ── the email code (Sam, 2026-12-04) ──────────────────────────────────────────────────────────────────────────
   * Microsoft 365 Safe Links opens every link in a message before the person does: both of Terence's links that
   * morning were verified within seconds from Microsoft addresses, so his own clicks met spent links (a risk named
   * in docs/session_8_handoff.md). The same email carries a sign-in code when the Magic Link template includes
   * {{ .Token }}; the person types it here and GoTrue's verify endpoint (type "email") answers with a session.
   * A scanner cannot type it. The session is stored through CPL_SESSION.adopt, the same store and announcement
   * the magic-link callback (consumeAuthHash) and the funding door use. */
  function verifyCode(email, token) {
    return fetch(SUPABASE_URL + "/auth/v1/verify", {
      method: "POST",
      headers: { apikey: SUPABASE_ANON, "Content-Type": "application/json" },
      body: JSON.stringify({ type: "email", email: email, token: token })
    });
  }
  function storeSession(t) {
    if (!t || !isValidJwt(t.access_token)) return false;
    if (window.CPL_SESSION && typeof CPL_SESSION.adopt === "function") return CPL_SESSION.adopt(t) !== false;
    // No keeper on the page: the record consumeAuthHash writes, in this tab only.
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ access_token: t.access_token, refresh_token: t.refresh_token || null,
        email: (t.user && t.user.email) || t.email || "", exp: Date.now() + (parseInt(t.expires_in || "3600", 10) * 1000) }));
      return true;
    } catch (e) { return false; }
  }

  /* ── the funding door (#2983; Sam, during the MAP CSM session, 2026-11-09) ──────────────────────────────────
   * The Auth mailer sends two emails an hour for the whole project, which locked the CSMs out. A mount opened with
   * door: true also offers "Ask an approver": the address goes to funding_access_request with the SHA-256 of a secret
   * this tab made; one of the four approvers says yes in the CSM Workspace; this tab, still open, sees it and claims a
   * session from the funding-door Edge Function with the secret. No email and no phrase. The session is the person's
   * own and opens the funding and CSM surfaces only (is_funding_reviewer()). */
  var DOOR_KEY = "cpl_funding_door";
  var DOOR_POLL_MS = 10000, DOOR_GIVE_UP_MS = 2 * 60 * 60 * 1000;
  var door = null, doorTimer = null;
  function doorRead() { try { return JSON.parse(sessionStorage.getItem(DOOR_KEY) || "null"); } catch (e) { return null; } }
  function doorWrite(d) { door = d; try { if (d) sessionStorage.setItem(DOOR_KEY, JSON.stringify(d)); else sessionStorage.removeItem(DOOR_KEY); } catch (e) { /* ignore */ } }
  function hex(bytes) { return Array.prototype.map.call(bytes, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function sha256(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (b) { return hex(new Uint8Array(b)); });
  }
  function rpc(name, body) {
    return fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, { method: "POST",
      headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON, "Content-Type": "application/json" },
      body: JSON.stringify(body) }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(String(r.status))); });
  }
  // A surface with no door mount of its own (the CSM Workspace's ended-access note) hears the door's words here:
  // a declined or lapsed request must not leave it saying "Asked" (COBIx on PR 3007).
  var doorSaid = null;
  function doorSay(text, kind) {
    doorSaid = { msg: text, kind: kind || "" };
    if (door) { door.msg = text; door.kind = kind || ""; doorWrite(door); }
    renderAll();
    try { window.dispatchEvent(new CustomEvent("cpl-funding-door-said", { detail: doorSaid })); } catch (e) { /* ignore */ }
  }
  function askAccess(email) {
    var raw = new Uint8Array(32); crypto.getRandomValues(raw);
    var secret = hex(raw);
    return sha256(secret).then(function (h) {
      return rpc("funding_access_request", { p_email: email, p_secret_hash: h }).then(function (r) {
        if (!r || !r.ok) {
          return { ok: false, why: r && r.why === "wait" ? "You asked a moment ago. Wait a few minutes and ask again."
            : r && r.why === "busy" ? "Many requests are waiting. Try again in a few minutes." : "The request did not go through. Check the address and try again." };
        }
        doorWrite({ id: r.id || null, secret: secret, hash: h, email: email, at: Date.now(),
          msg: "Asked. If this address is on the MAP team, an approver will see it in the Funding Follow-up Dashboard. Keep this tab open: it signs you in when one of them approves.", kind: "ok" });
        startDoorPoll();
        return { ok: true };
      });
    });
  }
  function claimDoor() {
    return fetch(SUPABASE_URL + "/functions/v1/funding-door", { method: "POST",
      headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON, "Content-Type": "application/json" },
      body: JSON.stringify({ id: door.id, secret: door.secret }) }).then(function (r) { return r.json(); });
  }
  function pollDoor() {
    if (!door || !door.id) return;
    if (Date.now() - door.at > DOOR_GIVE_UP_MS) { stopDoorPoll(); doorSay("No approval yet. Ask again, or reach an approver directly.", "err"); return; }
    rpc("funding_access_status", { p_id: door.id, p_secret_hash: door.hash }).then(function (st) {
      if (st === "approved") {
        stopDoorPoll();
        doorSay("Approved. Signing you in…", "");
        return claimDoor().then(function (s) {
          if (s && s.ok && s.access_token && window.CPL_SESSION && typeof CPL_SESSION.adopt === "function") {
            CPL_SESSION.adopt(s);
            doorWrite(null);
            renderAll();
            refreshActiveTab();
            return;
          }
          doorSay("The approval came through but the sign-in did not (" + ((s && s.why) || "no answer") + "). Ask again.", "err");
        });
      }
      if (st === "denied") { stopDoorPoll(); doorSay("An approver declined the request.", "err"); }
      else if (st === "expired" || st === "claimed") { stopDoorPoll(); doorSay("That approval has lapsed. Ask again.", "err"); }
    }).catch(function () { /* a missed poll; the next one tries again */ });
  }
  function startDoorPoll() { stopDoorPoll(); if (door && door.id) doorTimer = setInterval(pollDoor, DOOR_POLL_MS); }
  function stopDoorPoll() { if (doorTimer) { clearInterval(doorTimer); doorTimer = null; } }

  function signOut() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    announce("cpl-reviewer-signed-out");
  }

  function announce(name) {
    try { window.dispatchEvent(new CustomEvent(name)); } catch (e) { /* ignore */ }
  }

  // After signing out, a gated tab already on screen must re-read. Gated tabs
  // already listen for cpl-tab-activated, so re-dispatching it for the LIVE tab
  // reuses proven wiring rather than adding a bespoke listener to each one.
  function refreshActiveTab() {
    try {
      var cur = currentTab();
      if (cur) window.dispatchEvent(new CustomEvent("cpl-tab-activated", { detail: { tab: cur } }));
    } catch (e) { /* ignore */ }
  }

  function ensureCss() {
    if (typeof document === "undefined" || document.getElementById("cobi-rsi-css")) return;
    var st = document.createElement("style");
    st.id = "cobi-rsi-css";
    st.textContent =
      ".cobi-rsi{border-top:1px solid var(--border,rgba(28,28,26,.14));padding-top:.5rem;margin-top:.35rem;font-family:inherit;}" +
      ".cobi-rsi-ttl{font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;" +
        "color:var(--text-muted,#6b7280);margin:0 0 .25rem;}" +
      ".cobi-rsi-sub{font-size:.75rem;color:var(--text-muted,#6b7280);margin:0 0 .45rem;line-height:1.4;}" +
      ".cobi-rsi-row{display:flex;gap:.35rem;align-items:center;flex-wrap:wrap;}" +
      ".cobi-rsi-in{flex:1 1 130px;min-width:0;padding:4px 8px;border:1px solid var(--border,#ccc);" +
        "border-radius:4px;font-size:.8rem;font-family:inherit;}" +
      ".cobi-rsi-go{padding:4px 10px;border:1px solid var(--seal-blue,#00356B);border-radius:4px;" +
        "background:var(--seal-blue,#00356B);color:#fff;font-size:.78rem;font-weight:700;cursor:pointer;font-family:inherit;}" +
      ".cobi-rsi-go[disabled]{opacity:.6;cursor:default;}" +
      ".cobi-rsi-alt{display:block;min-height:24px;margin:.4rem 0 0;padding:0;border:0;background:none;" +
        "color:inherit;font-size:.75rem;font-family:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}" +
      // color:inherit on purpose: the box sits on light and dark surfaces, and --seal-blue has no dark value.
      ".cobi-rsi-out{padding:4px 10px;border:1px solid var(--border,#ccc);border-radius:4px;" +
        "background:var(--surface-2,#f5f5f5);font-size:.78rem;font-weight:600;cursor:pointer;font-family:inherit;}" +
      ".cobi-rsi-who{font-size:.78rem;color:var(--text-body,#3A3A36);margin:0 0 .4rem;word-break:break-all;}" +
      ".cobi-rsi-msg{font-size:.72rem;margin-top:.4rem;min-height:1em;line-height:1.4;}" +
      ".cobi-rsi-coderow{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin-top:.45rem;}" +
      ".cobi-rsi-lab{font-size:.75rem;color:var(--text-body);}" +
      ".cobi-rsi-code{width:13ch;min-height:24px;padding:4px 8px;border:1px solid var(--border);border-radius:4px;" +
        "background:transparent;color:inherit;font-size:.9rem;font-family:inherit;letter-spacing:.15em;font-variant-numeric:tabular-nums;}" +
      ".cobi-rsi-verify{min-height:24px;padding:0 2px;border:0;background:none;color:inherit;font-size:.78rem;font-weight:700;" +
        "font-family:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}" +
      ".cobi-rsi-verify[disabled]{opacity:.6;cursor:default;}" +
      ".cobi-rsi-code:focus-visible,.cobi-rsi-verify:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}" +
      ".cobi-rsi-msg.err{color:var(--danger-text,#c00);}" +
      // The confirm page is a card on a scrim (Sam, 2026-12-11): a solid surface, never the glass --surface, so the
      // page behind cannot wash through the text. Sam asked for a filled Sign in button here, the one filled control.
      ".cobi-rsi-confirm{position:fixed;inset:0;z-index:10000;overflow:auto;background:var(--scrim,rgba(20,20,30,.55));" +
        "display:flex;align-items:center;justify-content:center;padding:clamp(1rem,6vh,4rem) 1rem;" +
        "font-family:'Source Sans 3',Arial,sans-serif;}" +
      ".cobi-rsi-confirm-box{position:relative;box-sizing:border-box;width:100%;max-width:28rem;margin:auto;padding:clamp(1.25rem,4vw,2rem);" +
        "background:var(--surface-opaque,#fff);color:var(--text-body,#3A3A36);border:1px solid var(--border-strong,rgba(28,28,26,.3));" +
        "border-radius:12px;box-shadow:0 12px 40px rgba(20,20,30,.28);font-family:inherit;line-height:1.45;}" +
      ".cobi-rsi-confirm-h{font-size:clamp(1.15rem,3vw,1.45rem);font-weight:700;margin:0 0 .5rem;color:var(--text-strong,inherit);}" +
      ".cobi-rsi-confirm-who{font-size:1rem;margin:0 0 1.25rem;word-break:break-all;}" +
      ".cobi-rsi-confirm-go{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:8rem;" +
        "padding:.55rem 1.4rem;border:1px solid var(--cobalt,#0047AB);border-radius:8px;background:var(--cobalt,#0047AB);" +
        "color:var(--on-accent,#fff);font-size:1rem;font-weight:700;font-family:inherit;text-decoration:none;cursor:pointer;}" +
      ".cobi-rsi-confirm-go:hover:not([disabled]){filter:brightness(1.08);}" +
      ".cobi-rsi-confirm-go[disabled]{opacity:.6;cursor:default;}" +
      // `hidden` must win over display:inline-flex, or the dead Sign in stays on screen beside the code fallback.
      ".cobi-rsi-confirm-go[hidden]{display:none;}" +
      // Close is an underlined word in the card's corner, so a failed link never traps the person.
      ".cobi-rsi-confirm-close{position:absolute;top:.6rem;right:.75rem;min-height:24px;padding:0 2px;border:0;background:none;" +
        "color:inherit;font-size:.9rem;font-family:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}" +
      ".cobi-rsi-confirm-close:focus-visible{outline:2px solid var(--focus-ring,#0047AB);outline-offset:2px;}" +
      ".cobi-rsi-confirm-go:focus-visible{outline:2px solid var(--focus-ring,#0047AB);outline-offset:3px;}" +
      ".cobi-rsi-msg.ok{color:var(--success-text,#2A7D4F);}";
    document.head.appendChild(st);
  }

  // ── Render ────────────────────────────────────────────────────────────────
  function renderMount(m) {
    if (!m || !m.el || !m.el.isConnected && !m.el.ownerDocument) return;
    ensureCss();
    var sess = getSession();
    if (sess) pendingClear();
    var pend = sess ? null : pendingRead();
    if ((pend ? pend.email : null) !== m.codeFor) m.code = "";
    m.codeFor = pend ? pend.email : null;
    m.el.innerHTML = "";
    var box = document.createElement("div");
    box.className = "cobi-rsi";

    var ttl = document.createElement("p");
    ttl.className = "cobi-rsi-ttl";
    ttl.textContent = sess ? "Signed in" : (m.title || "Admin sign-in");
    box.appendChild(ttl);

    if (sess) {
      var who = document.createElement("p");
      who.className = "cobi-rsi-who";
      // Never says "you are a reviewer" — this page cannot know that. The
      // database decides, and the gated tabs render that answer themselves.
      who.textContent = sess.email || "(signed in)";
      box.appendChild(who);
      var outBtn = document.createElement("button");
      outBtn.type = "button";
      outBtn.className = "cobi-rsi-out";
      outBtn.setAttribute("data-rsi-signout", "");
      outBtn.textContent = "Sign out";
      outBtn.addEventListener("click", function () {
        signOut();
        renderAll();
        refreshActiveTab();
      });
      box.appendChild(outBtn);
      m.el.appendChild(box);
      return;
    }

    var sub = document.createElement("p");
    sub.className = "cobi-rsi-sub";
    sub.textContent = m.blurb
      || "A personal one-time link, for the tabs the team phrase does not open (Admin, Team Phrases). Your address must be on the reviewer list.";
    box.appendChild(sub);

    var row = document.createElement("div");
    row.className = "cobi-rsi-row";
    var input = document.createElement("input");
    input.type = "email";
    input.className = "cobi-rsi-in";
    input.placeholder = "you@rccd.edu";
    input.autocomplete = "email";
    input.setAttribute("data-rsi-email", "");
    input.setAttribute("aria-label", "Your reviewer email address");
    input.value = m.draft || "";
    input.addEventListener("input", function () { m.draft = input.value; });

    var go = document.createElement("button");
    go.type = "button";
    go.className = "cobi-rsi-go";
    go.setAttribute("data-rsi-send", "");
    go.textContent = m.sendLabel || "Email me a link";

    var out = document.createElement("div");
    out.className = "cobi-rsi-msg" + (m.msgKind ? " " + m.msgKind : "");
    out.setAttribute("data-rsi-msg", "");
    out.setAttribute("role", "status");
    out.setAttribute("aria-live", "polite");
    out.textContent = m.msg || "";

    // Write through the mount record FIRST, then reflect it on whichever node
    // is live RIGHT NOW — never on the `out` captured when this closure was
    // built. A re-render between "Sending…" and the result (init() re-running,
    // a tab activation, a sign-out elsewhere) detaches that node, and writing
    // to it leaves the control frozen on "Sending…" forever: the send looks
    // like it hung when it actually succeeded or failed. Same fix, same reason,
    // as team_phrase_header.js's say().
    function say(text, kind) {
      m.msg = text; m.msgKind = kind || "";
      var live = (m.el && m.el.querySelector("[data-rsi-msg]")) || out;
      if (!live) return;
      live.className = "cobi-rsi-msg" + (m.msgKind ? " " + m.msgKind : "");
      live.textContent = m.msg;
    }

    // Same staleness rule as say(): re-enable the button that is live now, not
    // the one captured above, or a re-render mid-send leaves a dead control.
    function busy(on) {
      var live = (m.el && m.el.querySelector("[data-rsi-send]")) || go;
      if (live) live.disabled = !!on;
    }

    function submit() {
      var v = String(m.draft || input.value || "").trim();
      // Deliberately permissive — the server is the authority on the address.
      // A regex strict enough to be worth having rejects real addresses.
      if (!v || v.indexOf("@") < 1) { say("Enter your email address.", "err"); return; }
      busy(true);
      say("Sending…", "");
      sendLink(v, m.returnTab).then(function (r) {
        busy(false);
        // Confirm on r.ok ONLY. An unconditional confirmation thanks someone
        // for a link that was never sent, and they wait for mail that is not
        // coming — the Sky155 "send note" defect, which is why the typed
        // address is KEPT here on failure instead of being cleared.
        if (r && r.ok) {
          // The code box opens for the address the mail went to (Sam, 2026-12-04): a mail scanner may spend the link.
          pendingWrite(v);
          m.draft = ""; m.codeFor = v; m.code = "";
          m.msg = "Check your email. Enter the code from it here, or open its link in this browser."; m.msgKind = "ok";
          renderMount(m);
          var cb = m.el && m.el.querySelector("[data-rsi-code]");
          if (cb) cb.focus();
          return;
        }
        say("Could not send the link (" + ((r && r.status) || "no response")
          + "). Your address is still here — try again.", "err");
      }).catch(function (e) {
        busy(false);
        say("Could not reach the sign-in service (" + (e && e.message ? e.message : "network error")
          + "). Your address is still here — try again.", "err");
      });
    }

    go.addEventListener("click", submit);
    input.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      e.preventDefault(); m.draft = input.value;
      // At the door the lead action answers Enter; the email link does once it is opened.
      var lead = m.door && !m.linkOpen && m.el.querySelector("[data-rsi-ask]");
      if (lead) lead.click(); else submit();
    });

    // The funding door (Sam, 2026-11-10, "yes to all", the clarity mock's decision 1): Ask an approver is the one
    // lead action, and the email link sits one click away, opened by "Use an email link instead". Every other
    // mount keeps the email link as its only action.
    row.appendChild(input);
    if (!m.door || m.linkOpen) row.appendChild(go);
    if (m.door) {
      var ask = document.createElement("button");
      ask.type = "button";
      ask.className = "cobi-rsi-go";
      ask.setAttribute("data-rsi-ask", "");
      ask.textContent = "Ask an approver";
      ask.addEventListener("click", function () {
        var v = String(m.draft || input.value || "").trim().toLowerCase();
        if (!v || v.indexOf("@") < 1) { say("Enter your work email address.", "err"); return; }
        ask.disabled = true;
        askAccess(v).then(function (r) {
          ask.disabled = false;
          if (r && r.ok) { m.draft = ""; m.msg = ""; renderAll(); return; }
          say(r.why, "err");
        }).catch(function (e) { ask.disabled = false; say("Could not reach the sign-in service (" + (e && e.message || "network error") + "). Try again.", "err"); });
      });
      row.insertBefore(ask, m.linkOpen ? go : null);
    }
    box.appendChild(row);
    if (m.door && !m.linkOpen) {
      var alt = document.createElement("button");
      alt.type = "button";
      alt.className = "cobi-rsi-alt";
      alt.setAttribute("data-rsi-uselink", "");
      alt.textContent = "Use an email link instead";
      alt.addEventListener("click", function () {
        m.draft = input.value; m.linkOpen = true; renderMount(m);
        var again = m.el.querySelector("[data-rsi-email]");
        if (again) again.focus();
      });
      box.appendChild(alt);
    }
    if (m.codeFor) {
      var codeRow = document.createElement("div");
      codeRow.className = "cobi-rsi-coderow";
      var codeId = "cobi-rsi-code-" + (mounts.indexOf(m) + 1);
      var lab = document.createElement("label");
      lab.className = "cobi-rsi-lab";
      lab.setAttribute("for", codeId);
      lab.textContent = "Sign-in code from the email to " + m.codeFor;
      var codeIn = document.createElement("input");
      codeIn.type = "text";
      codeIn.id = codeId;
      codeIn.className = "cobi-rsi-code";
      codeIn.setAttribute("data-rsi-code", "");
      codeIn.setAttribute("inputmode", "numeric");
      codeIn.setAttribute("autocomplete", "one-time-code");
      codeIn.setAttribute("maxlength", "10");
      codeIn.setAttribute("spellcheck", "false");
      codeIn.value = m.code || "";
      codeIn.addEventListener("input", function () { m.code = codeIn.value; });
      var verify = document.createElement("button");
      verify.type = "button";
      verify.className = "cobi-rsi-verify";
      verify.setAttribute("data-rsi-verify", "");
      verify.textContent = "Verify";
      var checkCode = function () {
        var code = String(m.code || codeIn.value || "").replace(/\s+/g, "");
        if (!/^\d{6,10}$/.test(code)) { say("Enter the sign-in code from the email.", "err"); return; }
        if (!pendingRead()) {
          m.msg = "That code has expired. Send a new code to your address."; m.msgKind = "err";
          renderMount(m);
          return;
        }
        var setBusy = function (on) { var live = m.el && m.el.querySelector("[data-rsi-verify]"); if (live) live.disabled = !!on; };
        setBusy(true);
        say("Checking the code.", "");
        verifyCode(m.codeFor, code).then(function (r) {
          return r && r.ok ? r.json() : null;
        }).then(function (t) {
          setBusy(false);
          if (t && storeSession(t)) {
            pendingClear();
            m.codeFor = null; m.code = ""; m.msg = ""; m.msgKind = "";
            renderAll();
            refreshActiveTab();
            return;
          }
          // The box stays for the next try (Sam's live test, 2026-12-11); only the typed code goes.
          m.code = "";
          var liveIn = m.el && m.el.querySelector("[data-rsi-code]");
          if (liveIn) { liveIn.value = ""; try { liveIn.focus(); } catch (e) { /* ignore */ } }
          say("That code did not work. It may have expired or been used already. Check the newest email from the sign-in service, or send a new code.", "err");
        }).catch(function () {
          setBusy(false);
          say("Could not reach the sign-in service. Your code is still here. Try again.", "err");
        });
      };
      verify.addEventListener("click", checkCode);
      codeIn.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        e.preventDefault(); m.code = codeIn.value; checkCode();
      });
      codeRow.appendChild(lab);
      codeRow.appendChild(codeIn);
      codeRow.appendChild(verify);
      box.appendChild(codeRow);
      var other = document.createElement("button");
      other.type = "button";
      other.className = "cobi-rsi-alt";
      other.setAttribute("data-rsi-codecancel", "");
      other.textContent = "Use a different email";
      other.addEventListener("click", function () {
        pendingClear();
        m.codeFor = null; m.code = ""; m.draft = ""; m.msg = ""; m.msgKind = "";
        renderAll();
        var again = m.el && m.el.querySelector("[data-rsi-email]");
        if (again) again.focus();
      });
      box.appendChild(other);
    }
    box.appendChild(out);
    if (m.door && door) {
      var dm = document.createElement("div");
      dm.className = "cobi-rsi-msg" + (door.kind ? " " + door.kind : "");
      dm.setAttribute("data-rsi-door", "");
      dm.setAttribute("role", "status");
      dm.textContent = door.msg || "";
      box.appendChild(dm);
    }
    m.el.appendChild(box);
  }

  /* ── the confirm page, #signin-confirm (Sam, 2026-12-04, 11:53 AM PT: "code plus a safer link") ──────────────────
   * The Magic Link email carries the sign-in code and a link to #signin-confirm?token_hash=…&type=email&email=…
   * Opening that page spends nothing: it reads the address and shows the email and one Sign in control. A mail
   * scanner that opens the link (Safe Links, Terence's two spent links that morning) makes no auth call, so the token
   * is still good when the person clicks. The click makes the one call, CPL_SESSION.verifyTokenHash (the same keeper
   * every sign-in goes through, #4192), and returns the person to the view they asked from (the stash sendLink
   * wrote). A spent or expired token says so and opens the code box (#4193) for the address, beside Send a new code.
   * The template text a person pastes into Supabase is in the PR that added this page. */
  var CONFIRM = "signin-confirm";
  var confirmEl = null;
  function confirmParams() {
    var h = String((typeof location !== "undefined" && location.hash) || "").replace(/^#/, "");
    if (h !== CONFIRM && h.indexOf(CONFIRM + "?") !== 0 && h.indexOf(CONFIRM + "/") !== 0) return null;
    var p = {};
    var q = h.indexOf("?") >= 0 ? h.slice(h.indexOf("?") + 1) : "";
    q.split("&").forEach(function (kv) {
      var i = kv.indexOf("=");
      if (i <= 0) return;
      try { p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { /* skip a garbled pair */ }
    });
    var email = String(p.email || "").trim();
    return { token_hash: p.token_hash || "", type: p.type || "email", email: /^[^\s@]+@[^\s@]+$/.test(email) ? email : "" };
  }
  var confirmKey = null;
  function closeConfirm(back) {
    if (confirmEl && confirmEl.parentNode) confirmEl.parentNode.removeChild(confirmEl);
    confirmEl = null;
    if (confirmKey) { document.removeEventListener("keydown", confirmKey); confirmKey = null; }
    try {
      if (back) location.replace("#" + back);
      else history.replaceState(null, "", location.pathname + location.search);
    } catch (e) { /* no history API: the session is kept all the same */ }
    renderAll();
    refreshActiveTab();
  }
  function finishConfirm() {
    if (!confirmEl) return;   // the keeper's announcement and the click's answer both land here; the first one acts
    var back = null;
    try { back = window.CPL_SESSION && CPL_SESSION.takeReturnTab ? CPL_SESSION.takeReturnTab() : null; } catch (e) { back = null; }
    if (!back) { try { back = sessionStorage.getItem(RETURN_KEY); sessionStorage.removeItem(RETURN_KEY); } catch (e) { back = null; } }
    closeConfirm(back && back !== CONFIRM && back.indexOf(CONFIRM) !== 0 ? back : null);
  }
  function renderConfirm() {
    var p = confirmParams();
    if (!p || typeof document === "undefined" || !document.body) return false;
    ensureCss();
    if (confirmEl && confirmEl.parentNode) confirmEl.parentNode.removeChild(confirmEl);
    var wrap = document.createElement("div");
    wrap.className = "cobi-rsi-confirm";
    wrap.setAttribute("data-rsi-confirm", "");
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "cobi-rsi-confirm-h");
    var box = document.createElement("div");
    box.className = "cobi-rsi-confirm-box";
    // Close (and Escape, and a click on the scrim) leaves the page without signing in, so a link that fails is never
    // a dead end. It spends nothing.
    var close = document.createElement("button");
    close.type = "button";
    close.className = "cobi-rsi-confirm-close";
    close.setAttribute("data-rsi-confirm-close", "");
    close.textContent = "Close";
    close.addEventListener("click", function () { closeConfirm(); });
    box.appendChild(close);
    var hd = document.createElement("h1");
    hd.id = "cobi-rsi-confirm-h";
    hd.className = "cobi-rsi-confirm-h";
    hd.textContent = "Sign in";
    box.appendChild(hd);
    if (p.email) {
      var who = document.createElement("p");
      who.className = "cobi-rsi-confirm-who";
      who.setAttribute("data-rsi-confirm-email", "");
      who.textContent = p.email;
      box.appendChild(who);
    }
    var go = document.createElement("button");
    go.type = "button";
    go.className = "cobi-rsi-confirm-go";
    go.setAttribute("data-rsi-confirm-go", "");
    go.textContent = "Sign in";
    box.appendChild(go);
    var msg = document.createElement("div");
    msg.className = "cobi-rsi-msg";
    msg.setAttribute("data-rsi-confirm-msg", "");
    msg.setAttribute("role", "status");
    msg.setAttribute("aria-live", "polite");
    box.appendChild(msg);
    var fallback = document.createElement("div");
    fallback.setAttribute("data-rsi-confirm-fallback", "");
    box.appendChild(fallback);
    function say(text, kind) { msg.textContent = text; msg.className = "cobi-rsi-msg" + (kind ? " " + kind : ""); }
    function offerCode(text) {
      go.hidden = true;
      say(text, "err");
      mountInto(fallback, { title: "Sign in with the code", sendLabel: "Send a new code", codeFor: p.email || null,
        blurb: "Enter the sign-in code from the same email, or send a new code to your address." });
    }
    if (!p.token_hash) offerCode("This sign-in link is incomplete. Enter the code from the email, or send a new code.");
    go.addEventListener("click", function () {
      if (go.disabled) return;
      if (!(window.CPL_SESSION && typeof CPL_SESSION.verifyTokenHash === "function")) {
        say("The sign-in service did not load. Reload the page and try again.", "err");
        return;
      }
      go.disabled = true;
      say("Signing in.", "");
      CPL_SESSION.verifyTokenHash(p.token_hash, p.type).then(function (r) {
        go.disabled = false;
        if (r && r.ok) { finishConfirm(); return; }
        offerCode("This sign-in link has expired or was already used. Enter the code from the email, or send a new code.");
      }).catch(function () {
        go.disabled = false;
        say("Could not reach the sign-in service. Your link is still good. Try again.", "err");
      });
    });
    wrap.appendChild(box);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) closeConfirm(); });
    if (confirmKey) document.removeEventListener("keydown", confirmKey);
    confirmKey = function (e) { if ((e.key === "Escape" || e.key === "Esc") && confirmEl === wrap) closeConfirm(); };
    document.addEventListener("keydown", confirmKey);
    document.body.appendChild(wrap);
    confirmEl = wrap;
    try { go.focus(); } catch (e) { /* ignore */ }
    return true;
  }

  function renderAll() { mounts.forEach(renderMount); }

  // Mount the control into `el`. opts: {title?, blurb?, returnTab?}.
  // Re-mounting the same element replaces its record rather than stacking a
  // second listener set — admin.js re-renders its whole pane on every read.
  function mountInto(el, opts) {
    if (!el) return null;
    opts = opts || {};
    var m = null;
    for (var i = 0; i < mounts.length; i++) { if (mounts[i].el === el) { m = mounts[i]; break; } }
    if (!m) { m = { el: el, draft: "", msg: "", msgKind: "" }; mounts.push(m); }
    m.title = opts.title;
    m.blurb = opts.blurb;
    m.returnTab = opts.returnTab;
    m.door = !!opts.door;
    m.sendLabel = opts.sendLabel;
    // The confirm page's fallback opens with the address already known: the code box for it, and the address in the
    // send box, so "Send a new code" is one click.
    if (opts.codeFor) { pendingWrite(opts.codeFor); m.draft = opts.codeFor; }
    renderMount(m);
    return m;
  }

  // Drop mounts whose element has left the document, so a tab that re-renders
  // repeatedly doesn't grow the list forever.
  function prune() {
    mounts = mounts.filter(function (m) {
      try { return m.el && m.el.ownerDocument && m.el.ownerDocument.contains(m.el); } catch (e) { return false; }
    });
  }

  // ── About-panel mount ─────────────────────────────────────────────────────
  function mountAbout() {
    if (typeof document === "undefined") return null;
    var panel = document.getElementById("cobiAboutPanel");
    if (!panel) return null;
    var host = panel.querySelector(".cobi-rsi-host");
    if (!host) {
      host = document.createElement("div");
      host.className = "cobi-rsi-host";
      panel.appendChild(host);
    }
    return mountInto(host, {
      title: "Admin sign-in",
      blurb: "A personal one-time link, for the tabs the team phrase does not open (Admin, Team Phrases). Your address must be on the reviewer list."
    });
  }

  var inited = false;
  function init() {
    ensureCss();
    if (!door) { door = doorRead(); if (door && door.id) startDoorPoll(); }
    mountAbout();
    if (!confirmEl) renderConfirm();
    if (inited) return;
    inited = true;
    // A link opened in a COBI tab already showing: the address changes, the page does not reload.
    window.addEventListener("hashchange", function () { if (!confirmEl) renderConfirm(); });
    // The code box on the confirm page signs in through the keeper too; once signed in, the page has done its job.
    window.addEventListener("cpl-session-changed", function (e) {
      if (confirmEl && e && e.detail && e.detail.signedIn) finishConfirm();
    });
    // The session can be minted by the magic-link callback or dropped by
    // another surface; re-render so About never shows a stale identity.
    window.addEventListener("cpl-tab-activated", function () { prune(); renderAll(); });
    window.addEventListener("cpl-reviewer-signed-out", function () { prune(); renderAll(); });
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(function () { mountAbout(); });
  }

  window.CPL_REVIEWER_SIGNIN = {
    init: init,
    mountInto: mountInto,
    mountAbout: mountAbout,
    render: renderAll,
    getSession: getSession,
    signOut: signOut,
    _sendLink: sendLink,
    _verifyCode: verifyCode,
    _renderConfirm: renderConfirm,
    _confirmParams: confirmParams,
    _askAccess: askAccess,
    _pollDoor: pollDoor,
    _door: function () { return door; },
    _currentTab: currentTab,
    _mounts: function () { return mounts; },
    _prune: prune,
    _pending: pendingRead,
    PENDING_KEY: PENDING_KEY,
    PENDING_TTL_MS: PENDING_TTL_MS,
    SESSION_KEY: SESSION_KEY,
    RETURN_KEY: RETURN_KEY
  };

  if (typeof module !== "undefined" && module.exports) module.exports = window.CPL_REVIEWER_SIGNIN;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
