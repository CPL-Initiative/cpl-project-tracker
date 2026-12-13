// My CPL Stories (#cpl-stories): the team's stories manager, a working port of the mock Sam approved in S800 and asked
// for on 2026-12-12 (S801). Owner Sam; Kristen uses it most (r-my-cpl-stories-mock-owner-sam-user-kristen-2026-12-12).
// The mock: CPLBrain/04-projects/cpl-initiative/my-cpl-stories/Main.dc.html. Its function is ported here, never its
// colors: every color is a First Light token.
//
// Sam, 2026-12-12, in session: "I want to create the manager board as fully functional ... but gray out the pii
// collecting fields so we can't store data there yet (full name, email)", then "add it as a cobi view accessible from
// the side menu to team phrase on majic link only". So:
//   * The data lives in cpl_stories (kb/migrations/2026-12-12_s801_cpl_stories.sql, PR #4676). Reads and writes go
//     through PostgREST with the Library's headers: the team phrase (x-team-pass) or a reviewer sign-in. Logged out,
//     the tab shows only the shared sign-in gate. Table missing: one plain line, nothing else breaks.
//   * The full legal name, the student's email and the signed release form are drawn DISABLED with the HELD line, and
//     nothing here sends them: payload() takes only the table's own columns, and guard() refuses a body that carries a
//     held key or an email-shaped value (updated_by, a staff reviewer's sign-in address, aside).
//   * The feature rating is the numbers 1-5, team only, never stars and never public
//     (r-story-feature-rating-numbers-team-only-sam-2026-12-12).
//   * Insert and PATCH only, never DELETE: Hide sets status Hidden. updated_by is the reviewer's email, or
//     "team phrase" when the phrase was used.
//   * Photos go to the private cpl-library bucket at stories/<story_key>-<epoch>.<ext> and show through an
//     authenticated fetch to a blob URL; photo_url (a picture already public on the MAP website) shows directly.
//   * Every view has an address: #cpl-stories, #cpl-stories/cards, #cpl-stories/story/<story_key>. The filter lasts
//     the visit only (tabs never remember a filter).
// Tests: tests/cpl_stories_tab.test.js.
(function () {
  "use strict";

  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  var SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
  var TABLE_URL = SUPABASE_URL + "/rest/v1/cpl_stories";
  var STORAGE = SUPABASE_URL + "/storage/v1";
  var BUCKET = "cpl-library";
  var TEAM_KEY = "cpl_team_pass";
  var WIDTH_KEY = "cplStoriesPanelW";
  var ROOT_ID = "cpl-stories-root";
  var TAB = "cpl-stories";
  var HELD = "Held: student data is not stored here yet (Sam, 2026-12-12).";
  // Never sent, whatever a control holds (r-story-permission-page-held-pii-team-library-sam-2026-12-12).
  var HELD_KEYS = ["legal", "email", "full_name", "release_file", "releaseFile", "legal_name", "phone"];
  var EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
  // The database's display_name check, in JavaScript: a full surname at the end is refused ("Matthew M." passes).
  // Mirrors #4676's check exactly: regexp_replace(display_name, ',?\s(Jr|Sr|II|III|IV)\.?$', '') !~ '\s[[:alpha:]''-]{2,}\.?$'
  // ("Mary Ann" is refused; "Mary Ann P.", "Matthew M." and "Santiago V., Jr." pass).
  var SUFFIX_RE = /,?\s(Jr|Sr|II|III|IV)\.?$/;
  var SURNAME_RE = /\s[\p{L}'-]{2,}\.?$/u;
  function fullSurname(name) { return SURNAME_RE.test(String(name || "").replace(SUFFIX_RE, "")); }
  var COLS = ["story_key", "display_name", "college", "path", "units", "units_label", "units_note", "headline", "short_story",
    "story", "full_story", "quote", "agency", "issuer", "transfer", "include_credential", "rating", "status", "status_why",
    "look", "consent", "consent_date", "release", "release_how", "photo_path", "photo_url", "original_path", "frame", "web", "source"];
  // The fields whose change makes a published story a draft again (the mock's rule): the words and the picture, not
  // the bookkeeping.
  var META = ["status", "status_why", "rating", "consent", "consent_date", "release", "release_how", "look", "source"];
  var STATUSES = ["Published", "Draft", "Needs a look", "Waiting on permission", "Hidden"];
  var CONSENTS = [["Not recorded", "Not recorded"], ["Asked", "Asked, waiting"], ["Given", "Agreed"], ["Declined", "Declined"], ["Withdrawn", "Withdrawn"]];
  var RELS = [["name", "Name as shown"], ["photo", "Photo"], ["story", "Story and words"], ["video", "Video or audio"]];
  var RELHOW = ["", "Online form", "Paper form, scanned", "The college's own release"];
  var FILTERS = [
    ["all", "All", function () { return true; }],
    ["look", "Needs a look", function (r) { return r.status === "Needs a look" || (r.look || []).length > 0; }],
    ["draft", "Drafts", function (r) { return r.status === "Draft"; }],
    ["wait", "Waiting on permission", function (r) { return r.status === "Waiting on permission"; }],
    ["published", "Published", function (r) { return r.status === "Published"; }],
    ["web", "On the MAP website", function (r) { return !!(r.web && r.web.name); }],
    ["hidden", "Hidden", function (r) { return r.status === "Hidden"; }]
  ];
  var PREVIEWS = [["hero", "Desktop hero"], ["short", "Short story"], ["slide", "Slide show"], ["long", "Long-form"],
    ["web", "MAP website"], ["fact", "Fact Sheet"], ["history", "Sources and history"]];
  var FRAME0 = { dx: 50, dy: 35, py: 35, zoom: 100, sigX: 5, sigY: 4 };
  var PHOTO_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
  var VIEW_MIN = 360, PANEL_MIN = 360, PANEL_STEP = 40;

  var state = {
    rows: null, loading: false, error: null, missing: false,
    view: "list", filter: "all", sel: null, draft: null, saved: null, isNew: false,
    errs: {}, msg: "", msgErr: false, busy: false, preview: "hero", mail: false, copied: "",
    pending: null, addOpen: false, arriveKey: null, photos: {}, panelW: null, lookNew: ""
  };

  // ── storage + headers (library.js's pattern: the phrase when there is one, else a reviewer sign-in) ──────────────
  function teamPhrase() { try { return window.localStorage.getItem(TEAM_KEY) || ""; } catch (e) { return ""; } }
  function reviewerSession() {
    try { return (window.CPL_REVIEWER_SIGNIN && window.CPL_REVIEWER_SIGNIN.getSession()) || null; } catch (e) { return null; }
  }
  function reviewerToken() { var s = reviewerSession(); return (s && s.access_token) || ""; }
  function unlocked() { return !!(teamPhrase() || reviewerToken()); }
  function headers(extra) {
    var h = { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON };
    var p = teamPhrase();
    if (p) h["x-team-pass"] = p;
    else { var rt = reviewerToken(); if (rt) h.Authorization = "Bearer " + rt; }
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) h[k] = extra[k];
    return h;
  }
  function whoWrites() {
    if (teamPhrase()) return "team phrase";
    var s = reviewerSession();
    return String((s && (s.email || (s.user && s.user.email))) || "reviewer sign-in").slice(0, 120);
  }

  // ── small helpers ────────────────────────────────────────────────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function copy(o) { return JSON.parse(JSON.stringify(o == null ? null : o)); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function stamp(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }
  function words(t) { return String(t || "").trim().split(/\s+/).filter(Boolean).length; }
  function frameOf(r) {
    var f = (r && r.frame) || {}, o = {};
    for (var k in FRAME0) { var n = parseFloat(f[k]); o[k] = isFinite(n) ? n : FRAME0[k]; }  // the mock kept "50%"
    return o;
  }
  function webOf(r) { var w = (r && r.web) || {}; return { name: w.name || "", path: w.path || "", quote: w.quote || "", college: w.college || "" }; }
  function relOf(r) { var x = (r && r.release) || {}; return { name: !!x.name, photo: !!x.photo, story: !!x.story, video: !!x.video }; }
  function consentWord(v) { var m = CONSENTS.filter(function (c) { return c[0] === v; })[0]; return m ? m[1] : (v || "Not recorded"); }
  function slugFor(name) {
    var s = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
    return (s || "story").replace(/^[^a-z0-9]+/, "");
  }
  function caption(r) {
    var lead = r.units ? r.units + " units of CPL" + (r.units_note ? " " + r.units_note : "")
      : (r.units_label && r.units_label.indexOf("TBD") < 0 ? r.units_label : "");
    return lead ? lead + (r.college ? " at " + r.college : "") : (r.college || "");
  }
  function credLine(r) {
    var n = String(r.display_name || "").split(/\s+/)[0] || "The student";
    if (r.agency && r.issuer) return n + "'s credit came from " + r.agency + " training, documented by " + r.issuer + ".";
    if (r.agency) return n + "'s credit came from " + r.agency + " training.";
    if (r.issuer) return n + "'s credit was documented by " + r.issuer + ".";
    return "";
  }
  function shortShown(r) {
    return String(r.short_story || "") + (r.include_credential && (r.issuer || r.agency) ? " Credit from " + (r.issuer || r.agency) + "." : "");
  }
  // The mock's Generate long story: the full story's sentences, course lines dropped, up to the slide's ~600 characters.
  function isCourse(p) {
    return /\(\d+(\.\d+)?( units?)?\)\s*$/i.test(p) || /^\d+ units? in /i.test(p) || /^[A-Z]{2,}[ -]?\d/.test(p) || /^[A-Z][a-z]+ \d{3}\b/.test(p) || /:$/.test(p);
  }
  function condense(r) {
    var cred = r.include_credential ? credLine(r) : "";
    var text = String(r.full_story || "").split(/\n+/).map(function (p) { return p.trim(); })
      .filter(function (p) { return p && !isCourse(p); }).join(" ").replace(/Impact( \([^)]*\))?:\s*/g, "");
    var sents = text.match(/[^.!?]+[.!?]+["”]?\s*/g) || [text];
    var room = 600 - (cred ? cred.length + 1 : 0), out = "";
    for (var i = 0; i < sents.length; i++) { if ((out + sents[i]).trim().length > room) break; out += sents[i]; }
    if (!out) out = text.slice(0, room - 1).replace(/\s+\S*$/, "") + "…";
    return (out.trim() + (cred ? " " + cred : "")).trim();
  }
  function blank() {
    return { story_key: "", display_name: "", college: "", path: "", units: null, units_label: "", units_note: "", headline: "",
      short_story: "", story: "", full_story: "", quote: "", agency: "", issuer: "", transfer: "", include_credential: false,
      rating: null, status: "Draft", status_why: "", look: [], consent: "Not recorded", consent_date: null,
      release: { name: false, photo: false, story: false, video: false }, release_how: "", photo_path: null, photo_url: null,
      original_path: null, frame: copy(FRAME0), web: {}, source: "" };
  }

  // ── what a write may carry ───────────────────────────────────────────────────────────────────────────────────────
  // payload(): the table's own columns only, so a held field can never ride along.
  function payload(d) {
    var out = {};
    COLS.forEach(function (c) { if (Object.prototype.hasOwnProperty.call(d, c)) out[c] = d[c]; });
    if (out.units === "" || out.units === undefined) out.units = null;
    if (out.consent_date === "") out.consent_date = null;
    if (out.photo_url === "") out.photo_url = null;
    out.updated_by = whoWrites();
    return out;
  }
  // guard(): the last check before a body leaves the page. A held key or an email-shaped value stops the write.
  function guard(body) {
    var bad = null;
    (function walk(v, key) {
      if (bad) return;
      if (key && HELD_KEYS.indexOf(key) >= 0) { bad = key; return; }
      if (typeof v === "string") { if (key !== "updated_by" && EMAIL_RE.test(v)) bad = key || "a value"; return; }
      if (v && typeof v === "object") for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) walk(v[k], Array.isArray(v) ? key : k);
    })(body, "");
    return bad;
  }
  // The database's own rules, checked first so the reason shows beside the field before a round trip.
  var TEXT_FIELDS = ["display_name", "college", "path", "units_label", "units_note", "headline", "short_story", "story", "full_story",
    "quote", "agency", "issuer", "transfer", "status_why", "release_how", "source"];
  var EMAIL_WORDS = "An email address cannot be stored in a story. Remove it and save again. " + HELD;
  var NAME_WORDS = "The name as shown is a first name and last initial, as published (Matthew M.). A full surname, or a two-word first name with no initial, is not stored here.";
  function precheck(d) {
    var errs = {};
    if (!String(d.display_name || "").trim()) errs.display_name = "Give the name as shown, as published on the MAP website.";
    else if (fullSurname(d.display_name)) errs.display_name = NAME_WORDS;
    if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(String(d.story_key || ""))) errs.story_key = "The story key is lower-case letters, digits and dashes, up to 60.";
    if (d.units != null && d.units !== "" && !/^[0-9]{1,3}(\.[0-9]{1,2})?$/.test(String(d.units))) errs.units = "Units are a number, such as 12 or 4.5.";
    if (d.photo_url && !/^https:\/\/[A-Za-z0-9.-]+\//.test(d.photo_url)) errs.photo_url = "The picture's address starts with https://.";
    TEXT_FIELDS.forEach(function (f) { if (EMAIL_RE.test(String(d[f] || ""))) errs[f] = EMAIL_WORDS; });
    var w = d.web || {};
    ["name", "path", "quote", "college"].forEach(function (k) { if (EMAIL_RE.test(String(w[k] || ""))) errs["web." + k] = EMAIL_WORDS; });
    (d.look || []).forEach(function (n) { if (EMAIL_RE.test(String(n))) errs.look = EMAIL_WORDS; });
    return errs;
  }
  // A refusal from the database, in plain words beside the field it names.
  function refusal(status, body) {
    var j = null; try { j = JSON.parse(body); } catch (e) { /* plain text */ }
    var msg = String((j && (j.message || j.hint)) || body || ""), code = j && j.code;
    if (status === 401 || status === 403) return { field: null, words: "The team phrase or sign-in was refused. Unlock again from the About menu and retry." };
    if (code === "23505" || /duplicate key/.test(msg)) return { field: "story_key", words: "Another story already has this key. Choose another." };
    var m = /check constraint "cpl_stories_([a-z_]+?)(?:_check)?"/.exec(msg);
    if (m) {
      if (m[1] === "no_email") return { field: "_email", words: EMAIL_WORDS };
      if (m[1] === "display_name") return { field: "display_name", words: NAME_WORDS };
      return { field: COLS.indexOf(m[1]) >= 0 ? m[1] : null, words: "The database refused this value (" + m[1].replace(/_/g, " ") + "): " + msg.slice(0, 160) };
    }
    return { field: null, words: "The save was refused (" + status + "). " + msg.slice(0, 200) };
  }
  function isMissing(status, body) {
    return status === 404 || /PGRST205|42P01|does not exist|Could not find the table/i.test(String(body || ""));
  }

  // ── addresses ────────────────────────────────────────────────────────────────────────────────────────────────────
  function arrivalParts() {
    if (window.CPL_SESSION && typeof window.CPL_SESSION.arrival === "function") return window.CPL_SESSION.arrival(TAB);
    var h = String(window.location.hash || "").replace(/^#/, "");
    if (h.indexOf(TAB + "/") !== 0) return null;
    return h.slice(TAB.length + 1).split("/").map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
  }
  function address() {
    if (state.sel && !state.isNew) return TAB + "/story/" + encodeURIComponent(state.sel);
    return state.view === "cards" ? TAB + "/cards" : TAB;
  }
  function writeAddress() {
    try {
      var cur = String(window.location.hash || "").replace(/^#/, "");
      if (cur !== address() && (cur === TAB || cur.indexOf(TAB + "/") === 0)) window.history.replaceState(null, "", "#" + address());
    } catch (e) { /* a sandboxed frame */ }
  }
  if (window.CPL_SESSION && typeof window.CPL_SESSION.viewAddress === "function") window.CPL_SESSION.viewAddress("cpl-stories", address);

  // ── data ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  function load() {
    if (!unlocked()) { state.rows = null; state.error = null; state.missing = false; render(); return Promise.resolve(); }
    state.loading = true; state.error = null; state.missing = false; render();
    return window.fetch(TABLE_URL + "?select=*&order=rating.desc.nullslast,display_name.asc", { headers: headers() }).then(function (res) {
      if (res.ok) return res.json();
      return res.text().then(function (t) {
        if (isMissing(res.status, t)) { state.missing = true; return null; }
        throw new Error("cpl_stories answered " + res.status);
      });
    }).then(function (rows) {
      state.loading = false;
      state.rows = rows ? (Array.isArray(rows) ? rows : []) : null;
      openArrival();
      render();
    }).catch(function (e) {
      state.loading = false; state.rows = null;
      state.error = "The stories could not be read (" + (e && e.message ? e.message : "cpl_stories") + "). Nothing is shown rather than a partial list.";
      render();
    });
  }
  function openArrival() {
    var key = state.arriveKey;
    if (!key || !state.rows) return;
    state.arriveKey = null;
    if (byKey(key)) openStory(key, true);
    else say("The link names a story that is not here now. The list shows every story.");
  }
  function byKey(k) { return (state.rows || []).filter(function (r) { return r.story_key === k; })[0] || null; }
  function say(t, err) { state.msg = t; state.msgErr = !!err; }

  function send(method, url, body) {
    var bad = guard(body);
    if (bad) return Promise.reject({ field: null, words: "Not saved: " + EMAIL_WORDS });
    return window.fetch(url, {
      method: method,
      headers: headers({ "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify(body)
    }).then(function (res) {
      if (res.ok) return res.json();
      return res.text().then(function (t) { throw refusal(res.status, t); });
    });
  }
  // Insert or PATCH only. There is no delete in this tab: Hide sets status Hidden.
  function save(extra) {
    if (!state.draft || state.busy) return Promise.resolve();
    var d = state.draft;
    if (extra) for (var k in extra) d[k] = extra[k];
    // The mock's rule: changing the words or picture of a published story makes it a draft until published again.
    if (!state.isNew && state.saved && state.saved.status === "Published" && d.status === "Published" && !(extra && extra.status)) {
      var changed = COLS.filter(function (c) { return META.indexOf(c) < 0 && JSON.stringify(d[c]) !== JSON.stringify(state.saved[c]); });
      if (changed.length) { d.status = "Draft"; d.status_why = "Edited after it was published. Publish to update every view."; }
    }
    state.errs = precheck(d);
    if (Object.keys(state.errs).length) { say("Not saved: see the note beside the field.", true); render(); return Promise.resolve(); }
    state.busy = true; say("Saving…"); render();
    var body = payload(d);
    var req = state.isNew ? send("POST", TABLE_URL, body)
      : send("PATCH", TABLE_URL + "?id=eq." + encodeURIComponent(state.saved.id), body);
    return req.then(function (rows) {
      var row = Array.isArray(rows) ? rows[0] : rows;
      if (!row || !row.story_key) row = Object.assign({}, state.saved || {}, body);
      var list = (state.rows || []).filter(function (r) { return r.story_key !== (state.saved ? state.saved.story_key : row.story_key); });
      list.push(row);
      state.rows = list;
      state.busy = false; state.isNew = false; state.sel = row.story_key; state.saved = row; state.draft = copy(row);
      say("Saved " + stamp(row.updated_at || new Date().toISOString()) + ".");
      writeAddress(); render();
    }).catch(function (r) {
      state.busy = false;
      var f = r && r.field;
      if (f === "_email") { state.errs = precheck(d); if (!Object.keys(state.errs).length) say(r.words, true); else say("Not saved: see the note beside the field.", true); }
      else if (f) { state.errs = {}; state.errs[f] = r.words; say("Not saved: see the note beside the field.", true); }
      else say((r && r.words) || "The save failed.", true);
      render();
    });
  }

  // ── photos: the private bucket, read with the same headers ──────────────────────────────────────────────────────
  function photoSrc(r) {
    if (!r) return "";
    if (r.photo_path) return state.photos[r.photo_path] || (fetchPhoto(r.photo_path), "");
    return r.photo_url || "";
  }
  function fetchPhoto(path) {
    if (!path || state.photos[path] !== undefined) return;
    state.photos[path] = "";
    window.fetch(STORAGE + "/object/authenticated/" + BUCKET + "/" + encodeURI(path), { headers: headers() }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.blob();
    }).then(function (b) {
      state.photos[path] = window.URL && window.URL.createObjectURL ? window.URL.createObjectURL(b) : "";
      render();
    }).catch(function () { /* no picture rather than a broken one */ });
  }
  function choosePhoto(file) {
    if (!file) return;
    if (!PHOTO_TYPES[file.type]) { say("A photo is a PNG, JPEG, WebP or GIF file.", true); render(); return; }
    var url = window.URL && window.URL.createObjectURL ? window.URL.createObjectURL(file) : "";
    state.pending = { file: file, url: url, name: file.name };
    render();
  }
  function usePending() {
    var p = state.pending, d = state.draft;
    if (!p || !d) return;
    if (!d.story_key) { state.errs = { story_key: "Give the story a key before its photo." }; render(); return; }
    var path = "stories/" + d.story_key + "-" + Date.now() + "." + PHOTO_TYPES[p.file.type];
    state.busy = true; say("Uploading the photo…"); render();
    window.fetch(STORAGE + "/object/" + BUCKET + "/" + encodeURI(path), {
      method: "POST", headers: headers({ "Content-Type": p.file.type, "x-upsert": "false" }), body: p.file
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw new Error("the store answered " + res.status + " " + String(t).slice(0, 120)); });
      state.busy = false;
      state.photos[path] = p.url;
      d.photo_path = path;
      if (!d.original_path) d.original_path = path;
      d.frame = copy(FRAME0);
      state.pending = null;
      say("The new photo is in place. Save to keep it with the story.");
      render();
    }).catch(function (e) { state.busy = false; say("The photo was not uploaded: " + e.message + ".", true); render(); });
  }

  // ── rendering ────────────────────────────────────────────────────────────────────────────────────────────────────
  function ensureCss() {
    if (document.getElementById("cst-css")) return;
    var st = document.createElement("style");
    st.id = "cst-css";
    st.textContent = [
      "#" + ROOT_ID + "{color:var(--text-body);}",
      ".cst-skip{position:absolute;left:-9999px;top:auto;}",
      ".cst-skip:focus{left:8px;z-index:1200;background:var(--surface-opaque);padding:6px 10px;}",
      ".cst-head{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:flex-end;justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:12px;}",
      ".cst-head h2{margin:0;font-family:Georgia,serif;font-weight:400;font-size:clamp(1.6rem,1.2rem + 1.5vw,2.3rem);color:var(--seal-blue-text);}",
      ".cst-sub{margin:4px 0 0;color:var(--text-muted);font-size:.9rem;max-width:var(--cpl-measure,none);}",
      ".cst-counts{display:flex;flex-wrap:wrap;gap:16px;margin:0;padding:0;list-style:none;}",
      ".cst-counts li{font-size:.85rem;color:var(--text-muted);}",
      ".cst-counts b{display:block;font-size:1.35rem;color:var(--text-strong);}",
      ".cst-bar{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;padding:10px 0;}",
      ".cst-lbl{font-size:.85rem;color:var(--text-muted);}",
      ".cst-w{font:inherit;font-size:.92rem;color:var(--accent-link);background:none;border:0;padding:0 2px;min-height:24px;line-height:24px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;text-align:left;}",
      ".cst-w[aria-pressed='true']{color:var(--text-strong);font-weight:700;text-decoration-thickness:2px;}",
      ".cst-w:disabled{color:var(--text-muted);cursor:not-allowed;}",
      "#" + ROOT_ID + " :focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}",
      ".cst-msg{margin:6px 0;font-size:.92rem;}",
      ".cst-msg.err,.cst-err{color:var(--danger-text);}",
      ".cst-err{display:block;margin:3px 0 0;font-size:.85rem;}",
      ".cst-box{margin:0 0 12px;padding:12px 14px;border:1px solid var(--border);border-radius:8px;background:var(--surface-opaque);}",
      ".cst-wrap{overflow-x:auto;border:1px solid var(--border);border-radius:8px;background:var(--surface-opaque);}",
      ".cst-t{width:100%;border-collapse:collapse;table-layout:fixed;font-size:.92rem;}",
      ".cst-t th,.cst-t td{text-align:left;vertical-align:top;padding:8px 10px;border-bottom:1px solid var(--border);overflow-wrap:anywhere;}",
      ".cst-t th{font-size:.8rem;color:var(--text-muted);font-weight:600;background:var(--surface-subtle);}",
      ".cst-t tr[aria-current='true'] td{background:var(--surface-2);}",
      ".cst-thumb{width:44px;height:44px;border-radius:50%;object-fit:cover;background:var(--surface-2);display:block;}",
      ".cst-hl{font-family:Georgia,serif;}",
      ".cst-dim{color:var(--text-muted);font-size:.85rem;}",
      ".cst-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;margin:0;padding:0;list-style:none;}",
      ".cst-card{border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--surface-opaque);}",
      ".cst-card[aria-current='true']{border-color:var(--focus-ring);}",
      ".cst-card img,.cst-card .cst-noimg{width:100%;height:160px;object-fit:cover;display:block;background:var(--surface-2);}",
      ".cst-card div{padding:10px 12px 12px;}",
      ".cst-main{transition:margin-right .15s ease;}",
      "@media (min-width:900px){#" + ROOT_ID + ".cst-beside .cst-main{margin-right:var(--cst-panel-w,480px);}}",
      ".cst-panel{position:fixed;right:0;bottom:0;z-index:1000;display:flex;width:min(480px,calc(100vw - 24px));background:var(--surface-opaque);border-left:1px solid var(--border-strong,var(--border));color:var(--text-body);}",
      ".cst-pgrip{flex:0 0 12px;align-self:stretch;cursor:col-resize;touch-action:none;background:transparent;}",
      ".cst-pgrip:hover,.cst-pgrip:focus-visible{background:var(--border);}",
      ".cst-pin{flex:1 1 auto;min-width:0;overflow-y:auto;overscroll-behavior:contain;padding:0 18px 24px 8px;}",
      ".cst-ptop{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:12px 0 10px;background:var(--surface-opaque);border-bottom:1px solid var(--border);}",
      ".cst-ptop h3{margin:0;font-family:Georgia,serif;font-weight:400;font-size:1.3rem;color:var(--seal-blue-text);overflow-wrap:anywhere;}",
      ".cst-sec{margin:18px 0 4px;font-size:.95rem;color:var(--seal-blue-text);border-top:1px solid var(--border);padding-top:12px;}",
      ".cst-f{display:block;margin:10px 0 0;}",
      ".cst-f>span{display:block;font-size:.8rem;font-weight:600;color:var(--text-muted);margin-bottom:3px;}",
      ".cst-f input[type=text],.cst-f input[type=date],.cst-f input[type=email],.cst-f input[type=url],.cst-f select,.cst-f textarea{width:100%;box-sizing:border-box;border:1px solid var(--border-strong,var(--border));border-radius:6px;padding:6px 8px;font:inherit;font-size:.92rem;color:var(--text-strong);background:var(--surface-opaque);}",
      ".cst-f textarea{min-height:110px;resize:vertical;line-height:1.45;}",
      ".cst-f input:disabled,.cst-f textarea:disabled{background:var(--surface-2);color:var(--text-muted);cursor:not-allowed;}",
      ".cst-held{display:block;margin:3px 0 0;font-size:.82rem;color:var(--text-muted);}",
      ".cst-chk{display:flex;gap:8px;align-items:center;margin:6px 0;font-size:.9rem;}",
      ".cst-hint{margin:4px 0 0;font-size:.82rem;color:var(--text-muted);}",
      ".cst-rate{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;}",
      ".cst-rate button{min-width:36px;min-height:36px;font:inherit;border:1px solid var(--border-strong,var(--border));border-radius:6px;background:var(--surface-opaque);color:var(--text-strong);cursor:pointer;}",
      ".cst-rate button[aria-pressed='true']{background:var(--seal-blue-text);border-color:var(--seal-blue-text);color:var(--surface-opaque);font-weight:700;}",
      ".cst-frame{position:relative;width:100%;aspect-ratio:5/3;overflow:hidden;border-radius:8px;background:var(--surface-2);cursor:grab;touch-action:none;margin-top:6px;}",
      ".cst-frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;}",
      ".cst-sig{position:absolute;font-family:Georgia,serif;font-style:italic;font-size:.9rem;color:var(--text-strong);background:var(--surface-opaque);border:1px dashed var(--text-strong);border-radius:999px;padding:2px 10px;}",
      ".cst-f input[type=range]{width:100%;}",
      ".cst-prev{margin-top:8px;border:1px solid var(--border);border-radius:8px;padding:12px;background:var(--surface-subtle);overflow-wrap:anywhere;}",
      ".cst-prev img{max-width:100%;border-radius:6px;object-fit:cover;}",
      ".cst-mail{white-space:pre-wrap;font-size:.9rem;line-height:1.5;border:1px solid var(--border);border-radius:8px;padding:12px;background:var(--surface-subtle);}",
      ".cst-acts{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:16px;}",
      ".cst-look{margin:8px 0 0;padding:6px 10px;border-radius:6px;background:var(--cpl-warn-bg);color:var(--cpl-warn-text);font-size:.88rem;}",
      "@media (max-width:899px){.cst-panel{top:0 !important;}}",
      "@media (max-width:560px){.cst-panel{width:100vw !important;}.cst-pgrip{display:none;}.cst-head{display:block;}.cst-t col.cst-c-hl,.cst-t col.cst-c-units{width:0;}}",
      "@media (prefers-reduced-motion:reduce){.cst-main{transition:none;}}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function counts(rows) {
    return {
      total: rows.length,
      web: rows.filter(function (r) { return r.web && r.web.name; }).length,
      look: rows.filter(FILTERS[1][2]).length,
      draft: rows.filter(FILTERS[2][2]).length
    };
  }
  function shown(rows) {
    var f = FILTERS.filter(function (x) { return x[0] === state.filter; })[0] || FILTERS[0];
    return rows.filter(f[2]).sort(function (a, b) {
      return (b.rating || 0) - (a.rating || 0) || String(a.display_name).localeCompare(String(b.display_name));
    });
  }
  function thumb(r, cls) {
    var src = photoSrc(r);
    return src ? '<img class="' + cls + '" src="' + esc(src) + '" alt="" style="object-position:' + frameOf(r).dx + "% " + frameOf(r).dy + '%">'
      : '<span class="' + cls + ' cst-noimg" aria-hidden="true"></span>';
  }
  function headHtml(rows) {
    var c = rows ? counts(rows) : null;
    return '<a class="cst-skip" href="#cst-list">Skip to the stories</a>' +
      '<div class="cst-head"><div><h2>My CPL Stories</h2>' +
      '<p class="cst-sub">Every student story in one place: edit the words once and see the story as a reader will. Owner: Sam. Used most by Kristen. Team only.</p></div>' +
      (c ? '<ul class="cst-counts"><li><b>' + c.total + "</b>stories</li><li><b>" + c.web + "</b>on the MAP website</li><li><b>" +
        c.look + "</b>need a look</li><li><b>" + c.draft + "</b>drafts</li></ul>" : "") + "</div>";
  }
  function toolbar(rows) {
    var h = '<div class="cst-bar" role="group" aria-label="Show stories"><span class="cst-lbl">Show</span>';
    FILTERS.forEach(function (f) {
      h += '<button type="button" class="cst-w" data-filter="' + f[0] + '" aria-pressed="' + (state.filter === f[0]) + '">' +
        esc(f[1]) + " (" + rows.filter(f[2]).length + ")</button>";
    });
    h += '</div><div class="cst-bar"><span class="cst-lbl">View as</span>' +
      '<button type="button" class="cst-w" data-view="list" aria-pressed="' + (state.view === "list") + '">List</button>' +
      '<button type="button" class="cst-w" data-view="cards" aria-pressed="' + (state.view === "cards") + '">Cards</button>' +
      '<button type="button" class="cst-w" data-act="add" aria-expanded="' + state.addOpen + '">Add a story</button></div>';
    if (state.addOpen) {
      h += '<div class="cst-box" role="region" aria-label="Add a story"><p class="cst-hint">A blank record opens beside the list as a draft. It stays a draft until it has a photo, units, a full story and the student’s permission. Spell the name as the MAP website does first, then the story deck.</p>' +
        '<div class="cst-acts"><button type="button" class="cst-w" data-act="new">Start a new story</button><button type="button" class="cst-w" data-act="add">Close</button></div></div>';
    }
    return h;
  }
  function listHtml(rows) {
    if (!rows.length) return '<p class="cst-msg" id="cst-list" tabindex="-1">No story matches this filter.</p>';
    var h = '<div class="cst-wrap" role="region" aria-label="Stories" tabindex="0" id="cst-list"><table class="cst-t"><colgroup>' +
      '<col style="width:64px"><col style="width:22%"><col class="cst-c-hl" style="width:32%"><col class="cst-c-units" style="width:9%"><col style="width:9%"><col style="width:24%"></colgroup>' +
      '<thead><tr><th scope="col">Photo</th><th scope="col">Student</th><th scope="col">Headline</th><th scope="col">Units</th><th scope="col">Feature (1-5)</th><th scope="col">Status and permission</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr' + (state.sel === r.story_key ? ' aria-current="true"' : "") + "><td>" + thumb(r, "cst-thumb") + "</td>" +
        '<td><button type="button" class="cst-w" data-open="' + esc(r.story_key) + '">' + esc(r.display_name) + '</button><br><span class="cst-dim">' + esc(r.college) + "</span></td>" +
        '<td class="cst-hl">' + esc(r.headline) + "</td><td>" + esc(r.units || "") + "</td><td>" + (r.rating ? esc(r.rating) : '<span class="cst-dim">Not rated</span>') + "</td>" +
        "<td>" + esc(r.status) + '<br><span class="cst-dim">Permission: ' + esc(consentWord(r.consent)) + "</span>" +
        (r.updated_at ? '<br><span class="cst-dim">' + esc(stamp(r.updated_at)) + "</span>" : "") + "</td></tr>";
    });
    return h + "</tbody></table></div>";
  }
  function cardsHtml(rows) {
    if (!rows.length) return '<p class="cst-msg" id="cst-list" tabindex="-1">No story matches this filter.</p>';
    var h = '<ul class="cst-cards" id="cst-list" aria-label="Stories">';
    rows.forEach(function (r) {
      h += '<li class="cst-card"' + (state.sel === r.story_key ? ' aria-current="true"' : "") + ">" + thumb(r, "") +
        '<div><button type="button" class="cst-w" data-open="' + esc(r.story_key) + '">' + esc(r.display_name) + '</button> <span class="cst-dim">' + esc(r.college) + "</span>" +
        '<p class="cst-hl" style="margin:6px 0">' + esc(r.headline) + '</p><span class="cst-dim">' + esc(r.status) + " · Feature " + (r.rating ? esc(r.rating) : "not rated") + "</span></div></li>";
    });
    return h + "</ul>";
  }

  // The editing sidebar's fields. A held field is drawn disabled with no data-f, so no handler can read it.
  function err(f) { return state.errs[f] ? '<span class="cst-err" role="alert">' + esc(state.errs[f]) + "</span>" : ""; }
  function field(label, f, value, opts) {
    opts = opts || {};
    var id = "cst-f-" + f.replace(/\./g, "-"), v = value == null ? "" : value;
    var ctl = opts.area ? '<textarea id="' + id + '" data-f="' + f + '"' + (opts.rows ? ' style="min-height:' + opts.rows + 'px"' : "") + ">" + esc(v) + "</textarea>"
      : '<input type="' + (opts.type || "text") + '" id="' + id + '" data-f="' + f + '" value="' + esc(v) + '"' + (state.errs[f] ? ' aria-invalid="true"' : "") + ">";
    return '<label class="cst-f" for="' + id + '"><span>' + esc(label) + "</span>" + ctl + (opts.hint ? '<span class="cst-hint" data-live="' + f + '">' + opts.hint + "</span>" : "") + err(f) + "</label>";
  }
  function heldField(label, id, type) {
    return '<label class="cst-f" for="' + id + '"><span>' + esc(label) + '</span><input type="' + (type || "text") + '" id="' + id + '" disabled aria-describedby="' + id + '-held" value="">' +
      '<span class="cst-held" id="' + id + '-held">' + esc(HELD) + "</span></label>";
  }
  function select(label, f, value, opts) {
    var id = "cst-f-" + f;
    return '<label class="cst-f" for="' + id + '"><span>' + esc(label) + '</span><select id="' + id + '" data-f="' + f + '">' +
      opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : (o || "Not signed yet"); return '<option value="' + esc(v) + '"' + (v === value ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") +
      "</select>" + err(f) + "</label>";
  }
  function range(label, k, val, min, max) {
    return '<label class="cst-f" for="cst-fr-' + k + '"><span>' + esc(label) + ': <span data-live="frame.' + k + '">' + val + "%" + "</span></span>" +
      '<input type="range" id="cst-fr-' + k + '" data-f="frame.' + k + '" min="' + min + '" max="' + max + '" value="' + val + '"></label>';
  }
  function frameStyle(fr) { return "object-position:" + fr.dx + "% " + fr.dy + "%;transform:scale(" + fr.zoom / 100 + ");transform-origin:" + fr.dx + "% " + fr.dy + "%"; }
  function previewHtml(d) {
    var src = photoSrc(d), fr = frameOf(d), img = function (h) { return src ? '<img src="' + esc(src) + '" alt="' + esc(d.display_name) + '" style="width:100%;height:' + h + "px;" + frameStyle(fr) + '">' : ""; };
    var who = "<strong>" + esc(d.display_name) + "</strong><br><span class=\"cst-dim\">" + esc(caption(d)) + "</span>";
    var w = webOf(d);
    switch (state.preview) {
      case "short": return who + '<p class="cst-hl">' + esc(shortShown(d)) + "</p>";
      case "slide": return img(160) + '<p class="cst-dim">My CPL Story · ' + esc(d.path) + '</p><p class="cst-hl" style="font-size:1.2rem">' + esc(d.headline) + "</p>" + who;
      case "long": return img(180) + "<h4 style=\"margin:8px 0 2px\">" + esc(d.display_name) + '</h4><p class="cst-dim">' + esc(d.path) + " · " + esc(d.college) + "</p><p><strong>" + esc(caption(d)) + "</strong></p><p>" + esc(d.story) + "</p>";
      case "web": return '<p class="cst-dim">On map.rccd.edu/cplstories today</p><p><strong>' + esc(w.name || "Not on the MAP website yet") + "</strong><br>" + esc(w.path) + "<br><em>" + esc(w.quote) + "</em><br>" + esc(w.college) + "</p>" +
        '<p class="cst-dim">The same card from this record</p><p><strong>' + esc(d.display_name) + "</strong><br>" + esc(d.path) + "<br><em>" + esc(d.quote || d.headline) + "</em><br>" + esc(caption(d)) + "</p>";
      case "fact": return img(140) + "<p>" + esc(d.path) + '</p><p class="cst-hl">' + esc(d.quote || d.headline) + '</p><p class="cst-dim">' + esc(d.display_name) + " · " + esc(d.college) + "</p>";
      case "history": return "<p><strong>Where the words came from.</strong> " + esc(d.source || "Not recorded") + "</p><p><strong>Status.</strong> " + esc(d.status) + ": " + esc(d.status_why || "no reason given") + "</p>" +
        "<p><strong>Permission.</strong> " + esc(consentWord(d.consent)) + (d.consent_date ? ", " + esc(d.consent_date) : "") + "</p><p><strong>Last saved.</strong> " + esc(stamp(d.updated_at) || "not saved yet") + (d.updated_by ? " by " + esc(d.updated_by) : "") +
        '. Each save files the record as it was in the story’s history table.</p>';
      default: return '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:center"><div>' + who + '<p class="cst-hl">' + esc(shortShown(d)) + "</p></div><div>" + img(150) + "</div></div>";
    }
  }
  function mailText(d) {
    var first = String(d.display_name || "").split(/\s+/)[0] || "there";
    return { subject: "May we share your CPL story?",
      body: "Dear " + first + ",\n\nThe California Community Colleges Chancellor's Office shares students' Credit for Prior Learning stories so that other students learn what their experience can earn. We would like to include yours.\n\nThis is how your story would read:\n\n" +
        d.display_name + " · " + caption(d) + "\n\n" + (d.story || d.short_story || "") +
        "\n\nIf you agree, reply to say which of these we may use: your name as shown, your photo, your story and words, and a video or audio recording. You may withdraw at any time.\n\nThank you,\nThe CPL Initiative team" };
  }
  function panelHtml() {
    var d = state.draft;
    if (!d) return "";
    var fr = frameOf(d), rel = relOf(d), w = webOf(d), src = photoSrc(d);
    var dirty = JSON.stringify(d) !== JSON.stringify(state.saved || blank());
    var h = '<aside class="cst-panel" id="cst-panel" aria-label="Edit story"><span class="cst-pgrip" id="cst-grip" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize the story panel"' +
      ' aria-valuemin="' + PANEL_MIN + '" aria-valuenow="' + (state.panelW || 480) + '"></span><div class="cst-pin" id="cst-pin">' +
      '<div class="cst-ptop"><h3 id="cst-ptitle" tabindex="-1">' + esc(d.display_name || "New story") + "</h3><span>" +
      (dirty ? '<button type="button" class="cst-w" data-act="undo">Undo edits</button> ' : "") +
      '<button type="button" class="cst-w" data-act="close">Close</button></span></div>';
    if (state.msg) h += '<p class="cst-msg' + (state.msgErr ? " err" : "") + '" role="status">' + esc(state.msg) + "</p>";
    h += '<p class="cst-hint">Permission: ' + esc(consentWord(d.consent)) + (d.updated_at ? ". Last saved " + esc(stamp(d.updated_at)) : ". Not saved yet") + ".</p>";

    h += '<h4 class="cst-sec">Status</h4>' + select("Status", "status", d.status, STATUSES) + field("Why it has this status", "status_why", d.status_why);
    h += '<div class="cst-f"><span id="cst-rate-l">Feature rating: ' + (d.rating ? d.rating + " of 5" : "not rated") + " (5 is featured most; team only, never shown publicly)</span>" +
      '<div class="cst-rate" role="group" aria-labelledby="cst-rate-l">' + [1, 2, 3, 4, 5].map(function (n) {
        return '<button type="button" data-rate="' + n + '" aria-pressed="' + (d.rating === n) + '" aria-label="Feature rating ' + n + ' of 5">' + n + "</button>";
      }).join("") + '</div><button type="button" class="cst-w" data-rate="0">Clear the rating</button></div>';

    h += '<h4 class="cst-sec">Preview</h4><div class="cst-bar" role="group" aria-label="Preview as">' + PREVIEWS.map(function (p) {
      return '<button type="button" class="cst-w" data-prev="' + p[0] + '" aria-pressed="' + (state.preview === p[0]) + '">' + esc(p[1]) + "</button>";
    }).join("") + '</div><div class="cst-prev" id="cst-prev" aria-live="polite">' + previewHtml(d) + "</div>";

    h += '<h4 class="cst-sec">Student</h4>' + heldField("Full name (kept in the record, never shown)", "cst-held-legal") +
      field("Name as shown (spelled as on the MAP website first, then the story deck)", "display_name", d.display_name, { hint: "First name and last initial, as published (Matthew M.)." }) +
      (state.isNew ? field("Story key (lower-case, used in the link)", "story_key", d.story_key) : "") +
      field("College", "college", d.college) + field("Transfer institution", "transfer", d.transfer) +
      field("Training agency", "agency", d.agency) + field("Credential issuer", "issuer", d.issuer) +
      '<label class="cst-chk"><input type="checkbox" data-f="include_credential"' + (d.include_credential ? " checked" : "") + "> Mention the agency and issuer in the long and short stories</label>" +
      field("From → to", "path", d.path) +
      '<div style="display:grid;grid-template-columns:minmax(0,90px) minmax(0,1fr);gap:10px">' + field("Units", "units", d.units) + field("Units note", "units_note", d.units_note) + "</div>" +
      field("Units label (when there is no number)", "units_label", d.units_label);
    h += '<div class="cst-f"><span>Needs a look</span>' + (d.look || []).map(function (n, i) {
      return '<p class="cst-look">' + esc(n) + ' <button type="button" class="cst-w" data-unlook="' + i + '">Resolve</button></p>';
    }).join("") + '<label class="cst-f" for="cst-look-new"><span>Add a note</span><input type="text" id="cst-look-new" value="' + esc(state.lookNew) + '"></label>' +
      '<button type="button" class="cst-w" data-act="look">Add the note</button>' + err("look") + "</div>";

    h += '<h4 class="cst-sec">Story</h4>' + field("Headline (slide show and cards)", "headline", d.headline) +
      field("Short story (the hero's mini story)", "short_story", d.short_story, { area: true, rows: 64 }) +
      field("Student's own words (optional)", "quote", d.quote) +
      field("Full story (up to 250 words; the long story is condensed from it)", "full_story", d.full_story, { area: true, rows: 200,
        hint: words(d.full_story) + " of 250 words" + (words(d.full_story) > 250 ? ". Over the limit: trim it before generating." : ".") }) +
      '<button type="button" class="cst-w" data-act="generate">Generate the long story</button>' +
      field("Long story (story page and long-form slide)", "story", d.story, { area: true,
        hint: String(d.story || "").length + " characters. The slide fits about 600. A story stays as written until someone presses Generate." });

    h += '<h4 class="cst-sec">Photo</h4><p class="cst-hint">Drag the photo to move it, or use the sliders; zoom crops in. The original stays as uploaded.</p>' +
      '<div class="cst-frame" id="cst-frame" aria-hidden="true">' + (src ? '<img id="cst-frame-img" src="' + esc(src) + '" alt="" style="' + frameStyle(fr) + '">' : "") +
      '<span class="cst-sig" id="cst-sig" style="left:' + fr.sigX + "%;bottom:" + fr.sigY + '%">My CPL Story</span></div>' +
      (src ? "" : '<p class="cst-hint">No photo yet.</p>') +
      range("Left to right", "dx", fr.dx, 0, 100) + range("Top to bottom, desktop hero and cards", "dy", fr.dy, 0, 100) +
      range("Top to bottom, phone band", "py", fr.py, 0, 100) + range("Zoom (crop)", "zoom", fr.zoom, 100, 250) +
      range("Signature from the left", "sigX", fr.sigX, 0, 56) + range("Signature from the bottom", "sigY", fr.sigY, 0, 85) +
      '<button type="button" class="cst-w" data-act="sigreset">Put the signature back in the corner</button>';
    if (d.original_path) {
      h += '<p class="cst-hint">Original kept as uploaded: ' + esc(d.original_path) + ". " +
        (d.photo_path !== d.original_path ? '<button type="button" class="cst-w" data-act="original">Go back to the original</button>' : "Framing never changes it.") + "</p>";
    }
    h += '<label class="cst-f" for="cst-file"><span>Upload a new photo (PNG, JPEG, WebP or GIF)</span><input type="file" id="cst-file" accept="image/png,image/jpeg,image/webp,image/gif"></label>';
    if (state.pending) {
      h += '<div class="cst-box"><strong>Use this new photo?</strong><p class="cst-hint">' + esc(state.pending.name) + '</p>' +
        (state.pending.url ? '<img src="' + esc(state.pending.url) + '" alt="The new photo" style="width:100%;aspect-ratio:5/3;object-fit:cover;border-radius:6px">' : "") +
        '<p class="cst-hint">Using it keeps the original, resets the framing, and saves with the story.</p><div class="cst-acts"><button type="button" class="cst-w" data-act="usephoto">Use the new photo</button>' +
        '<button type="button" class="cst-w" data-act="droppending">Keep the current one</button></div></div>';
    }
    h += field("Picture already on the MAP website (https address, shown when there is no upload)", "photo_url", d.photo_url, { type: "url" });

    h += '<h4 class="cst-sec">Permission and media release</h4>' + select("Student agreed we may share the story", "consent", d.consent, CONSENTS) +
      field("Date", "consent_date", d.consent_date, { type: "date" }) + heldField("Student's email", "cst-held-email", "email") +
      '<fieldset class="cst-f" style="border:0;padding:0;margin:10px 0 0"><legend style="font-size:.8rem;font-weight:600;color:var(--text-muted)">The signed release allows</legend>' +
      RELS.map(function (x) { return '<label class="cst-chk"><input type="checkbox" data-f="release.' + x[0] + '"' + (rel[x[0]] ? " checked" : "") + "> " + esc(x[1]) + "</label>"; }).join("") + "</fieldset>" +
      select("How it was signed", "release_how", d.release_how || "", RELHOW) +
      heldField("Signed copy of the release form", "cst-held-release", "file") +
      '<div class="cst-acts"><button type="button" class="cst-w" data-act="mail" aria-expanded="' + state.mail + '">Draft the permission email</button></div>';
    if (state.mail) {
      var m = mailText(d);
      h += '<div class="cst-box" role="region" aria-label="Permission email draft"><p class="cst-hint">COBI drafts the email; a person sends it from their own mailbox and types the address there. Nothing here keeps the address.</p>' +
        "<p><strong>Subject:</strong> " + esc(m.subject) + '</p><div class="cst-mail" id="cst-mail">' + esc(m.body) + "</div>" +
        '<div class="cst-acts"><button type="button" class="cst-w" data-act="copymail">Copy the email</button><button type="button" class="cst-w" data-act="asked">Mark as asked</button>' +
        (state.copied ? '<span role="status">' + esc(state.copied) + "</span>" : "") + "</div></div>";
    }

    h += '<h4 class="cst-sec">MAP website card</h4>' + field("Name on the card", "web.name", w.name) + field("Path on the card", "web.path", w.path) +
      field("Quote on the card", "web.quote", w.quote) + field("College on the card", "web.college", w.college);
    h += '<h4 class="cst-sec">Source</h4>' + field("Where the words came from (the MAP website, the story deck slide)", "source", d.source);

    h += '<div class="cst-acts"><button type="button" class="cst-w" data-act="save"' + (state.busy ? " disabled" : "") + ">Save</button>" +
      '<button type="button" class="cst-w" data-act="publish"' + (state.busy ? " disabled" : "") + ">Publish to every view</button>" +
      (state.isNew ? "" : '<button type="button" class="cst-w" data-act="hide"' + (state.busy ? " disabled" : "") + ">Hide</button>") + "</div>" +
      '<p class="cst-hint">Hide keeps the story and takes it off every view; nothing here deletes a story.</p></div></aside>';
    return h;
  }

  function render() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    ensureCss();
    root.style.cssText = "";
    var focusId = document.activeElement && root.contains(document.activeElement) ? document.activeElement.id : null;
    var pin = document.getElementById("cst-pin"), scroll = pin ? pin.scrollTop : 0;
    if (!unlocked()) {
      state.sel = null; state.draft = null;
      root.innerHTML = headHtml(null);
      if (window.CPL_TEAM_PHRASE && typeof window.CPL_TEAM_PHRASE.lockedBanner === "function") {
        root.appendChild(window.CPL_TEAM_PHRASE.lockedBanner({ what: "My CPL Stories", onUnlocked: load }));
      } else {
        root.insertAdjacentHTML("beforeend", '<p class="cst-msg">My CPL Stories opens with the team phrase or a reviewer sign-in. Unlock from the About menu in the header.</p>');
      }
      layout(root);
      return;
    }
    if (state.missing) { root.innerHTML = headHtml(null) + '<p class="cst-msg" role="status">The stories table is not set up yet.</p>'; layout(root); return; }
    if (state.error) { root.innerHTML = headHtml(null) + '<p class="cst-msg err" role="alert">' + esc(state.error) + "</p>"; layout(root); return; }
    if (!state.rows) { root.innerHTML = headHtml(null) + '<p class="cst-msg">Loading the stories…</p>'; layout(root); return; }
    var rows = state.rows, list = shown(rows);
    root.innerHTML = '<div class="cst-main">' + headHtml(rows) + toolbar(rows) +
      (state.msg && !state.draft ? '<p class="cst-msg' + (state.msgErr ? " err" : "") + '" role="status">' + esc(state.msg) + "</p>" : "") +
      (state.view === "cards" ? cardsHtml(list) : listHtml(list)) + "</div>" + panelHtml();
    layout(root);
    var p2 = document.getElementById("cst-pin");
    if (p2) p2.scrollTop = scroll;
    if (focusId) { var again = document.getElementById(focusId); if (again && again.focus) again.focus(); }
  }

  // ── the sidebar beside the view (commons_subjects.js's rule): the view gives up the panel's width, a resize stops
  //    where VIEW_MIN of the view is left, below 900px it covers the view, its top row with Close stays frozen ─────
  function headerBottom() {
    var h = document.querySelector("body > .header") || document.querySelector(".header");
    var b = h && h.getBoundingClientRect ? h.getBoundingClientRect().bottom : 0;
    return b > 0 ? Math.round(b) : 0;
  }
  function panelMax() {
    var vw = window.innerWidth || 1280, root = document.getElementById(ROOT_ID);
    if (vw < 900) return Math.max(PANEL_MIN, vw - 24);
    var left = root && root.getBoundingClientRect ? Math.max(0, Math.round(root.getBoundingClientRect().left)) : 0;
    return Math.max(PANEL_MIN, vw - left - VIEW_MIN);
  }
  function savedWidth() {
    if (state.panelW) return state.panelW;
    try { state.panelW = parseInt(window.localStorage.getItem(WIDTH_KEY), 10) || null; } catch (e) { state.panelW = null; }
    return state.panelW;
  }
  function layout(root) {
    var panel = document.getElementById("cst-panel");
    if (!panel) { root.classList.remove("cst-beside"); root.style.removeProperty("--cst-panel-w"); return; }
    var w = Math.min(savedWidth() || 480, panelMax());
    if ((window.innerWidth || 1280) >= 900) panel.style.width = w + "px";
    panel.style.top = headerBottom() + "px";
    root.classList.add("cst-beside");
    root.style.setProperty("--cst-panel-w", w + "px");
    var g = document.getElementById("cst-grip");
    if (g) { g.setAttribute("aria-valuemax", String(panelMax())); g.setAttribute("aria-valuenow", String(w)); }
  }
  function setWidth(w) {
    w = Math.max(PANEL_MIN, Math.min(panelMax(), Math.round(w)));
    state.panelW = w;
    try { window.localStorage.setItem(WIDTH_KEY, String(w)); } catch (e) { /* a width is no filter; storage may be blocked */ }
    var root = document.getElementById(ROOT_ID);
    if (root) layout(root);
  }

  // ── actions ──────────────────────────────────────────────────────────────────────────────────────────────────────
  function openStory(key, fromAddress) {
    var r = byKey(key);
    if (!r) return;
    state.sel = key; state.saved = r; state.draft = copy(r); state.isNew = false; state.errs = {}; state.msg = "";
    state.mail = false; state.pending = null; state.copied = ""; state.lookNew = "";
    if (!fromAddress) writeAddress();
    render();
    var t = document.getElementById("cst-ptitle"); if (t && t.focus && !fromAddress) t.focus();
  }
  function startNew() {
    state.sel = "__new"; state.saved = null; state.draft = blank(); state.isNew = true; state.errs = {}; state.msg = "";
    state.addOpen = false; state.mail = false; state.pending = null;
    render();
    var t = document.getElementById("cst-f-display_name"); if (t && t.focus) t.focus();
  }
  function closePanel() {
    var key = state.sel;
    state.sel = null; state.draft = null; state.saved = null; state.isNew = false; state.errs = {}; state.msg = ""; state.pending = null; state.mail = false;
    writeAddress(); render();
    var b = key && document.querySelector('[data-open="' + String(key).replace(/"/g, "") + '"]'); if (b && b.focus) b.focus();
  }
  function setPath(d, f, v) {
    var parts = f.split(".");
    if (parts.length === 2) {
      var o = d[parts[0]] && typeof d[parts[0]] === "object" ? copy(d[parts[0]]) : {};
      o[parts[1]] = v; d[parts[0]] = o;
    } else d[f] = v;
  }
  function onField(el, live) {
    var d = state.draft, f = el.getAttribute("data-f");
    if (!d || !f) return;
    var v = el.type === "checkbox" ? !!el.checked : el.type === "range" ? parseInt(el.value, 10) : el.value;
    if (f.indexOf("release.") === 0) { var rel = relOf(d); rel[f.slice(8)] = v; d.release = rel; }
    else if (f.indexOf("frame.") === 0) { var fr = frameOf(d); fr[f.slice(6)] = v; d.frame = fr; }
    else setPath(d, f, v);
    if (f === "display_name" && state.isNew) {
      var auto = slugFor(v);
      if (!d._keyTyped) { d.story_key = auto; var k = document.getElementById("cst-f-story_key"); if (k) k.value = auto; }
    }
    if (f === "story_key") d._keyTyped = true;
    if (f === "consent" && v === "Given" && !d.consent_date) d.consent_date = today();
    if (live) { refreshLive(f); return; }
    render();
  }
  function refreshLive(f) {
    var d = state.draft;
    if (f.indexOf("frame.") === 0) {
      var fr = frameOf(d), img = document.getElementById("cst-frame-img"), sig = document.getElementById("cst-sig"), lab = document.querySelector('[data-live="' + f + '"]');
      if (img) img.setAttribute("style", frameStyle(fr));
      if (sig) { sig.style.left = fr.sigX + "%"; sig.style.bottom = fr.sigY + "%"; }
      if (lab) lab.textContent = fr[f.slice(6)] + "%";
    }
    if (f === "full_story") { var h = document.querySelector('[data-live="full_story"]'); if (h) h.textContent = words(d.full_story) + " of 250 words" + (words(d.full_story) > 250 ? ". Over the limit: trim it before generating." : "."); }
    if (f === "story") { var s = document.querySelector('[data-live="story"]'); if (s) s.textContent = String(d.story || "").length + " characters. The slide fits about 600. A story stays as written until someone presses Generate."; }
    if (f === "display_name") { var t = document.getElementById("cst-ptitle"); if (t) t.textContent = d.display_name || "New story"; }
    var p = document.getElementById("cst-prev");
    if (p) p.innerHTML = previewHtml(d);
  }
  function act(a, el) {
    var d = state.draft;
    switch (a) {
      case "add": state.addOpen = !state.addOpen; render(); return;
      case "new": startNew(); return;
      case "close": closePanel(); return;
      case "undo": state.draft = copy(state.saved || blank()); state.errs = {}; state.msg = "Edits undone."; render(); return;
      case "save": save(); return;
      case "publish": save({ status: "Published", status_why: "Published to every view on " + stamp(new Date().toISOString()) + "." }); return;
      case "hide": save({ status: "Hidden", status_why: "Hidden on " + stamp(new Date().toISOString()) + "." }); return;
      case "generate":
        if (words(d.full_story) > 250) { say("The full story is over 250 words; trim it before generating.", true); render(); return; }
        d.story = condense(d); d.status = "Draft"; d.status_why = "Long story generated from the full story on " + stamp(new Date().toISOString()) + ". Read it before publishing.";
        render(); return;
      case "sigreset": var fr = frameOf(d); fr.sigX = 5; fr.sigY = 4; d.frame = fr; render(); return;
      case "original": d.photo_path = d.original_path; d.frame = copy(FRAME0); render(); return;
      case "usephoto": usePending(); return;
      case "droppending": state.pending = null; render(); return;
      case "look":
        var inp = document.getElementById("cst-look-new"), n = String(inp ? inp.value : "").trim();
        if (!n) return;
        if (EMAIL_RE.test(n)) { state.errs.look = EMAIL_WORDS; render(); return; }
        d.look = (d.look || []).concat([n.slice(0, 300)]); state.lookNew = ""; delete state.errs.look; render(); return;
      case "mail": state.mail = !state.mail; state.copied = ""; render(); return;
      case "copymail":
        var m = mailText(d), text = "Subject: " + m.subject + "\n\n" + m.body;
        try { if (window.navigator.clipboard) window.navigator.clipboard.writeText(text); } catch (e) { /* the text stays on screen */ }
        state.copied = "Copied. Paste it into your email."; render(); return;
      case "asked":
        d.consent = "Asked"; d.consent_date = today(); d.status = "Waiting on permission";
        d.status_why = "Asked the student for permission on " + stamp(new Date().toISOString()) + ".";
        save(); return;
    }
  }

  var wired = false;
  function wire(root) {
    if (wired) return;
    wired = true;
    root.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!t || !root.contains(t) || t.disabled) return;
      if (t.hasAttribute("data-filter")) { state.filter = t.getAttribute("data-filter"); render(); return; }
      if (t.hasAttribute("data-view")) { state.view = t.getAttribute("data-view"); writeAddress(); render(); return; }
      if (t.hasAttribute("data-open")) { openStory(t.getAttribute("data-open")); return; }
      if (t.hasAttribute("data-rate")) { var n = parseInt(t.getAttribute("data-rate"), 10); state.draft.rating = n || null; render(); return; }
      if (t.hasAttribute("data-prev")) { state.preview = t.getAttribute("data-prev"); render(); return; }
      if (t.hasAttribute("data-unlook")) { var i = parseInt(t.getAttribute("data-unlook"), 10); state.draft.look = (state.draft.look || []).filter(function (x, j) { return j !== i; }); render(); return; }
      if (t.hasAttribute("data-act")) act(t.getAttribute("data-act"), t);
    });
    root.addEventListener("input", function (e) {
      var el = e.target;
      if (el && el.id === "cst-look-new") { state.lookNew = el.value; return; }
      if (el && el.hasAttribute && el.hasAttribute("data-f") && el.type !== "checkbox" && el.tagName !== "SELECT") onField(el, true);
    });
    root.addEventListener("change", function (e) {
      var el = e.target;
      if (!el) return;
      if (el.id === "cst-file") { choosePhoto(el.files && el.files[0]); return; }
      if (el.hasAttribute && el.hasAttribute("data-f") && (el.type === "checkbox" || el.tagName === "SELECT")) onField(el, false);
    });
    root.addEventListener("keydown", function (e) {
      if (e.target && e.target.id === "cst-grip") {
        var now = state.panelW || 480;
        if (e.key === "ArrowLeft") setWidth(now + PANEL_STEP);
        else if (e.key === "ArrowRight") setWidth(now - PANEL_STEP);
        else if (e.key === "Home") setWidth(480);
        else return;
        e.preventDefault();
        return;
      }
      if (e.key === "Escape" && state.draft && document.getElementById("cst-panel") && document.getElementById("cst-panel").contains(e.target)) closePanel();
    });
    root.addEventListener("pointerdown", function (e) {
      var g = e.target && e.target.id === "cst-grip" ? e.target : null, fr = e.target && e.target.closest ? e.target.closest("#cst-frame") : null;
      if (g) {
        e.preventDefault();
        var sx = e.clientX, sw = state.panelW || g.parentNode.getBoundingClientRect().width || 480;
        var move = function (ev) { setWidth(sw - (ev.clientX - sx)); };
        var up = function () { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); };
        document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
        return;
      }
      if (fr && state.draft) {
        var f0 = frameOf(state.draft), x0 = e.clientX, y0 = e.clientY, wd = fr.clientWidth || 1, ht = fr.clientHeight || 1;
        var clamp = function (n) { return Math.max(0, Math.min(100, Math.round(n))); };
        var mv = function (ev) {
          var f = frameOf(state.draft); f.dx = clamp(f0.dx - (ev.clientX - x0) / wd * 100); f.dy = clamp(f0.dy - (ev.clientY - y0) / ht * 100);
          state.draft.frame = f; refreshLive("frame.dx"); refreshLive("frame.dy");
          var a = document.getElementById("cst-fr-dx"), b = document.getElementById("cst-fr-dy"); if (a) a.value = f.dx; if (b) b.value = f.dy;
        };
        var upf = function () { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", upf); };
        document.addEventListener("pointermove", mv); document.addEventListener("pointerup", upf);
      }
    });
    window.addEventListener("resize", function () { var r = document.getElementById(ROOT_ID); if (r && state.draft) layout(r); });
  }

  // Each visit starts fresh: the filter and the open story come only from the address (tabs never remember a filter).
  function visit() {
    var a = arrivalParts() || [];
    state.filter = "all"; state.addOpen = false; state.msg = "";
    state.sel = null; state.draft = null; state.saved = null; state.isNew = false; state.pending = null; state.mail = false;
    state.view = a[0] === "cards" ? "cards" : "list";
    state.arriveKey = a[0] === "story" && a[1] ? a[1] : null;
  }
  function activate() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return Promise.resolve();
    wire(root);
    visit();
    return load();
  }
  window.addEventListener("cpl-tab-activated", function (e) {
    if (e && e.detail && e.detail.tab === TAB && wired) activate();
  });
  function reloadIfHere() {
    var cur = window.CPL_TABS && typeof window.CPL_TABS.current === "function" ? window.CPL_TABS.current() : null;
    if (cur === TAB && wired) load();
  }
  window.addEventListener("cpl-session-changed", reloadIfHere);
  window.addEventListener("cpl-team-pass-unlocked", reloadIfHere);

  window.CPL_STORIES_TAB = {
    activate: activate, render: render, load: load, _state: state,
    _payload: payload, _guard: guard, _precheck: precheck, _fullSurname: fullSurname, _refusal: refusal, _condense: condense, _address: address, _heldKeys: HELD_KEYS
  };
})();
