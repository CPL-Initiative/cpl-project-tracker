// MAP Users tab (map_users.js) — jsdom test.
//
// Guards:
//  (a) Rule 4 (both HTMLs identical) + the nav button / pane / lazy-boot are
//      present in BOTH HTMLs (the tab is lazy-loaded, so there's no static
//      <script src> tag — the loadScript boot is the wiring to check);
//  (b) the public aggregate renders a per-college table with role-mix chips +
//      the headline stat boxes;
//  (c) XSS — a college / role string is HTML-ESCAPED in the table and the roster
//      (the data is synced from MAP — treat as untrusted);
//  (d) authHeaders: logged-out → anon Bearer (never an empty/garbled Bearer) +
//      no x-team-pass; a team phrase → the x-team-pass header; a reviewer token
//      → that token as Bearer;
//  (e) rosterHtml: no rows → a sign-in gate message (not a throw); rows → names
//      + emails, escaped.
//
// Run from repo root: `npm test` (or `node tests/map_users.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

// ── Part A — static invariants on the shipped HTML ──
const cpl = fs.readFileSync("CPL_Dashboard.html", "utf8");
const idx = fs.readFileSync("index.html", "utf8");
check("Rule 4: CPL_Dashboard.html === index.html", cpl === idx);
[["CPL_Dashboard.html", cpl], ["index.html", idx]].forEach(function (p) {
  check("nav button in " + p[0], /data-tab="map-users"[^>]*>MAP Users</.test(p[1]));
  check("pane #map-users-root in " + p[0], /id="map-users-root"/.test(p[1]));
  check("lazy boot loadScript in " + p[0], /loadScript\('map_users\.js', 'CPL_MAP_USERS_TAB'/.test(p[1]));
});

// ── Part B — behavior, loaded into jsdom ──
const SRC = fs.readFileSync("map_users.js", "utf8");

function makeWin(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="map-users-root"></div></body></html>',
    { url: "https://example.org/", runScripts: "dangerously" });
  const w = dom.window;
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  // session/team-pass fixtures
  if (opts.reviewerToken) {
    w.sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: opts.reviewerToken, email: "rev@x.edu" }));
  }
  if (opts.teamPass) w.localStorage.setItem("cpl_team_pass", opts.teamPass);
  // fetch mock
  w.fetch = function (url, init) {
    w.__lastFetch = { url: url, init: init || {} };
    return Promise.resolve({
      ok: true,
      json: function () { return Promise.resolve(opts.fetchData || []); },
    });
  };
  // Execute map_users.js as a real script so it gets a proper `window`.
  const el = w.document.createElement("script");
  el.textContent = SRC;
  w.document.body.appendChild(el);
  return w;
}

// roleChips: sorted by count desc, escaped
(function () {
  const w = makeWin();
  const api = w.CPL_MAP_USERS_TAB;
  const chips = api._roleChips({ "Faculty": 3, "Ambassador": 10, "<b>x": 1 });
  check("roleChips: highest count first", chips.indexOf("Ambassador 10") < chips.indexOf("Faculty 3"));
  check("roleChips: escapes role text", chips.indexOf("&lt;b&gt;x") >= 0 && chips.indexOf("<b>x") < 0);
})();

// authHeaders: logged-out → the public key alone: no team-pass, and no Bearer, empty or not
(function () {
  const w = makeWin();
  const h = w.CPL_MAP_USERS_TAB._authHeaders();
  check("authHeaders logged-out: the public key on apikey, and no Bearer",
    h.apikey === w.CPL_API.key && !("Authorization" in h));
  check("authHeaders logged-out: no x-team-pass", !("x-team-pass" in h));
})();

// authHeaders: team phrase → x-team-pass header present
(function () {
  const w = makeWin({ teamPass: "open-sesame" });
  const h = w.CPL_MAP_USERS_TAB._authHeaders();
  check("authHeaders team-phrase: x-team-pass sent", h["x-team-pass"] === "open-sesame");
})();

// authHeaders: reviewer token → that token used as Bearer
(function () {
  const tok = "aaaa." + "b".repeat(60) + ".cccc";
  const w = makeWin({ reviewerToken: tok });
  const h = w.CPL_MAP_USERS_TAB._authHeaders();
  check("authHeaders reviewer: uses the access token as Bearer", h.Authorization === "Bearer " + tok);
})();

// rosterHtml: empty → gate (no throw); rows → escaped names/emails
(function () {
  const w = makeWin();
  const api = w.CPL_MAP_USERS_TAB;
  const empty = api._rosterHtml([]);
  check("rosterHtml empty: shows a gate message, no table",
  /sign in at the top right|no users/i.test(empty) && empty.indexOf("<table") < 0);
  // Signed out, the gated read returns no rows by design. "No roster rows
  // returned" read as "no records" (Sam, 2026-10-12, S371), so the signed-out
  // line says why first and points at the sign-in, at the top right of the page.
  check("rosterHtml empty, signed out: says sign in, never 'No roster rows returned'",
    /show once you sign in at the top right of the page \(Account on a phone\)/.test(empty) && !/No roster rows returned/.test(empty)
      && !/About menu|Sign in menu/.test(empty));
  const filled = api._rosterHtml([{ first_name: "Ada", last_name: "<x>", email: "a@b.edu", role_name: "Faculty", username: "ada" }]);
  check("rosterHtml rows: renders a table with the email", filled.indexOf("a@b.edu") >= 0 && filled.indexOf("<table") >= 0);
  check("rosterHtml rows: escapes the name", filled.indexOf("&lt;x&gt;") >= 0 && filled.indexOf("Ada <x>") < 0);
})();

// Session 88 — UserStatus / Disciplines / Last-updated in the roster.
(function () {
  const w = makeWin();
  const api = w.CPL_MAP_USERS_TAB;
  check("statusBadge Active → green badge", /mapu-st-active/.test(api._statusBadge("Active")));
  check("statusBadge Inactive → muted badge", /mapu-st-inactive/.test(api._statusBadge("Inactive")));
  check("statusBadge empty → em dash", api._statusBadge("") === "—");
  check("discCell empty → em dash", api._discCell("") === "—");
  check("discCell ≤2 → inline list", /Math, English/.test(api._discCell("Math, English")));
  const many = api._discCell("A, B, C, D");
  check("discCell >2 → 'N disciplines' chip", /4 disciplines/.test(many));
  check("discCell keeps the full list in the title", many.indexOf('title="A, B, C, D"') >= 0);
  check("discCell escapes the title (XSS)", api._discCell("<x>").indexOf("&lt;x&gt;") >= 0);
  const roster = api._rosterHtml([{ first_name: "Ada", last_name: "L", email: "a@b.edu",
    role_name: "Faculty", username: "ada", user_status: "Active",
    disciplines: "Math, English, History", last_updated_on: "2026-06-15" }]);
  check("rosterHtml header has Status/Disciplines/Last updated",
    /Status<\/th>/.test(roster) && /Disciplines<\/th>/.test(roster) && /Last updated<\/th>/.test(roster));
  check("rosterHtml row shows the Active badge", /mapu-st-active/.test(roster));
  check("rosterHtml row shows the last-updated date", roster.indexOf("2026-06-15") >= 0);
  check("rosterHtml row collapses 3 disciplines to a chip", /3 disciplines/.test(roster));
})();

// Session 88 — the public summary shows '(N active)' from active_count.
(function () {
  const w = makeWin();
  const api = w.CPL_MAP_USERS_TAB;
  api._state.summary = [
    { college: "Foothill", user_count: 12, active_count: 9, role_mix: { Faculty: 12 }, last_synced: "2026-06-30T18:55:30Z" },
    { college: "De Anza", user_count: 3, active_count: 0, role_mix: { Ambassador: 3 }, last_synced: "2026-06-30T18:55:30Z" },
  ];
  api._state.loading = false; api._state.error = null;
  const root = w.document.getElementById("map-users-root");
  api.render(root);
  const html = root.innerHTML;
  check("render: shows '(9 active)' when active_count>0", html.indexOf("(9 active)") >= 0);
  check("render: omits '(0 active)' (pre-sync / all-inactive)", html.indexOf("(0 active)") < 0);
})();

// render: stat boxes + table + XSS-escape of a college name
(function () {
  const w = makeWin();
  const api = w.CPL_MAP_USERS_TAB;
  api._state.summary = [
    { college: 'Foothill <script>', user_count: 12, role_mix: { Faculty: 12 }, last_synced: "2026-06-30T18:55:30Z" },
    { college: "De Anza", user_count: 3, role_mix: { Ambassador: 3 }, last_synced: "2026-06-30T18:55:30Z" },
  ];
  api._state.loading = false; api._state.error = null;
  const root = w.document.getElementById("map-users-root");
  api.render(root);
  const html = root.innerHTML;
  check("render: headline shows total users (15)", html.indexOf(">15<") >= 0 || html.indexOf("15</div>") >= 0);
  check("render: a table row per college", (html.match(/mapu-rosterbtn/g) || []).length === 2);
  check("render: XSS — college name escaped, no live <script> element",
    root.getElementsByTagName("script").length === 0 && html.indexOf("Foothill &lt;script&gt;") >= 0);
  // filter narrows to one
  api._state.q = "anza";
  api.render(root);
  check("render: filter narrows to 1 college", (root.innerHTML.match(/mapu-rosterbtn/g) || []).length === 1);
})();

// filteredSorted: default = most users first
(function () {
  const w = makeWin();
  const api = w.CPL_MAP_USERS_TAB;
  api._state.summary = [{ college: "A", user_count: 1 }, { college: "B", user_count: 9 }];
  api._state.q = ""; api._state.sort = "users";
  const r = api._filteredSorted();
  check("filteredSorted: most users first", r[0].college === "B");
  api._state.sort = "college";
  check("filteredSorted: A–Z sort", api._filteredSorted()[0].college === "A");
})();

// nudge: roster filter (incl. CEO) + recipients + mailto building from PICKS
(function () {
  const w = makeWin();
  const api = w.CPL_MAP_USERS_TAB;
  const c = {
    primary_contact: "Pat Lee", primary_contact_email: "pat@x.edu",
    vpaa: "Sam VP", vpaa_email: "vpaa@x.edu",
    vpss: "Jo VP", vpss_email: "not-an-email", // dropped (no @)
    ceo: "Dr. Prez", ceo_email: "ceo@x.edu",
  };
  // CEO is one of the nudge roles
  check("nudge roles include CEO", api._nudgeRoles.some(function (r) { return r.key === "ceo"; }));
  const roster = api._nudgeRoster(c);
  check("nudge roster: keeps only valid emails (drops the no-@ VPSS)",
    roster.length === 3 && !roster.some(function (x) { return x.email === "not-an-email"; }));
  check("nudge roster: includes the CEO row with name + email",
    roster.some(function (x) { return x.key === "ceo" && x.name === "Dr. Prez" && x.email === "ceo@x.edu"; }));
  check("nudge roster: each entry carries a human label",
    roster.every(function (x) { return typeof x.label === "string" && x.label.length > 0; }));
  const recips = api._nudgeRecipients(c);
  check("nudge recipients: keeps only valid emails", recips.length === 3 && recips.indexOf("pat@x.edu") >= 0 && recips.indexOf("not-an-email") < 0);
  // buildNudgeMailto now takes the PICKS the user chose (a subset of the roster)
  const mailto = api._buildNudgeMailto("Foothill College", roster);
  check("nudge mailto: starts with mailto:", mailto.indexOf("mailto:") === 0);
  check("nudge mailto: addresses the valid emails", decodeURIComponent(mailto).indexOf("pat@x.edu") >= 0 && decodeURIComponent(mailto).indexOf("ceo@x.edu") >= 0);
  check("nudge mailto: subject names the college", decodeURIComponent(mailto).indexOf("Foothill College") >= 0);
  // unchecking is just a shorter picks array
  const onlyCeo = roster.filter(function (x) { return x.key === "ceo"; });
  const mailto2 = decodeURIComponent(api._buildNudgeMailto("X", onlyCeo));
  check("nudge mailto: unchecked recipients are excluded",
    mailto2.indexOf("ceo@x.edu") >= 0 && mailto2.indexOf("pat@x.edu") < 0);
  check("nudge mailto: no picks → still a valid mailto (blank To)",
    api._buildNudgeMailto("X", null).indexOf("mailto:") === 0 && api._buildNudgeMailto("X", []).indexOf("mailto:") === 0);
  // the MAP dashboard deep-link (3rd arg) lands in the email body when present
  const mailtoUrl = decodeURIComponent(api._buildNudgeMailto("X", roster, "https://map.example/college/abc"));
  check("nudge mailto: includes the MAP dashboard URL when supplied", mailtoUrl.indexOf("https://map.example/college/abc") >= 0);
  // "No URL at all" was the original assertion, but the body now always carries
  // the CPL Initiative help link (Session 120 boilerplate). What must still be
  // absent is the per-college DEEP LINK when we don't have one.
  check("nudge mailto: omits the college deep-link line when not supplied",
    !/Open your MAP CPL Dashboard/.test(decodeURIComponent(api._buildNudgeMailto("X", roster))));
  // the college's user roster (4th arg) lands in the body, sorted by role then last name
  const userRoster = [
    { first_name: "Zoe", last_name: "Young", role_name: "Faculty Reviewer", email: "zoe@x.edu" },
    { first_name: "Al", last_name: "Adams", role_name: "Ambassador", email: "al@x.edu" },
  ];
  const withRoster = decodeURIComponent(api._buildNudgeMailto("X", roster, "", userRoster));
  check("nudge mailto: roster block lists the college's users", withRoster.indexOf("Zoe Young") >= 0 && withRoster.indexOf("Al Adams") >= 0);
  check("nudge mailto: roster header carries the count (2)", /current MAP CPL users \(2\)/.test(withRoster));
  check("nudge mailto: roster sorted by role (Ambassador before Faculty)", withRoster.indexOf("Al Adams") < withRoster.indexOf("Zoe Young"));
  check("nudge mailto: roster omitted when not supplied / empty",
    decodeURIComponent(api._buildNudgeMailto("X", roster)).indexOf("current MAP CPL users") < 0 &&
    decodeURIComponent(api._buildNudgeMailto("X", roster, "", [])).indexOf("current MAP CPL users") < 0);
})();

// rosterEmailBlock: name/role/email line per user; empty → ""
(function () {
  const w = makeWin();
  const api = w.CPL_MAP_USERS_TAB;
  check("rosterEmailBlock empty → empty string", api._rosterEmailBlock([]) === "" && api._rosterEmailBlock(null) === "");
  const block = api._rosterEmailBlock([{ first_name: "Ada", last_name: "Lovelace", role_name: "Faculty", email: "ada@x.edu" }]);
  check("rosterEmailBlock: one line per user with name/role/email",
    block.indexOf("Ada Lovelace") >= 0 && block.indexOf("Faculty") >= 0 && block.indexOf("ada@x.edu") >= 0);
})();

// nudge picker: showNudgePicker renders all recipients CHECKED with a confirm action
(function () {
  const w = makeWin({ teamPass: "p" });
  const api = w.CPL_MAP_USERS_TAB;
  const roster = [
    { key: "primary_contact", label: "Primary Contact", name: "Pat", email: "pat@x.edu" },
    { key: "ceo", label: "CEO / President", name: "Prez", email: "ceo@x.edu" },
  ];
  const userRoster = [
    { first_name: "Ada", last_name: "Lovelace", role_name: "Faculty", email: "ada@x.edu" },
    { first_name: "Bo", last_name: "Bell", role_name: "Ambassador", email: "bo@x.edu" },
  ];
  api._showNudgePicker("Foothill College", roster, "https://map.example/foothill", userRoster);
  const ov = w.document.getElementById("mapu-picker");
  check("nudge picker: a dialog overlay is mounted", !!ov);
  const boxes = ov.querySelectorAll("[data-pick]");
  check("nudge picker: a checkbox per recipient", boxes.length === 2);
  check("nudge picker: all recipients start checked", Array.prototype.every.call(boxes, function (b) { return b.checked; }));
  check("nudge picker: has an open-draft + cancel action", !!ov.querySelector("[data-pick-go]") && !!ov.querySelector("[data-pick-cancel]"));
  check("nudge picker: recipient name/email shown + escaped", ov.innerHTML.indexOf("pat@x.edu") >= 0);
  check("nudge picker: shows the MAP dashboard link when on file",
    ov.innerHTML.indexOf("https://map.example/foothill") >= 0 && /MAP CPL Dashboard/.test(ov.innerHTML));
  // user-roster checklist: a Check-All master + a checkbox per user, all checked
  const allBox = ov.querySelector("[data-roster-all]");
  const userBoxes = ov.querySelectorAll("[data-roster-user]");
  check("nudge picker: Check-All master present + checked", !!allBox && allBox.checked);
  check("nudge picker: a checkbox per roster user, all checked", userBoxes.length === 2 && Array.prototype.every.call(userBoxes, function (b) { return b.checked; }));
  check("nudge picker: roster header shows the user count (2)", /Include our user roster \(2\)/.test(ov.innerHTML));
  check("nudge picker: roster lists each user", ov.innerHTML.indexOf("Ada Lovelace") >= 0 && ov.innerHTML.indexOf("Bo Bell") >= 0);
  // Check-All unchecks every user
  allBox.checked = false; allBox.dispatchEvent(new w.Event("change"));
  check("nudge picker: Check-All off → all roster users unchecked", Array.prototype.every.call(userBoxes, function (b) { return !b.checked; }));
  // unchecking one user flips the master off
  allBox.checked = true; allBox.dispatchEvent(new w.Event("change"));
  userBoxes[0].checked = false; userBoxes[0].dispatchEvent(new w.Event("change"));
  check("nudge picker: unchecking a user un-checks the master", !allBox.checked);
  // cancel removes it
  ov.querySelector("[data-pick-cancel]").click();
  check("nudge picker: cancel closes the dialog", !w.document.getElementById("mapu-picker"));
})();

// render: a college that was nudged shows a "last nudged" line (signed-in)
(function () {
  const w = makeWin({ teamPass: "p" });
  const api = w.CPL_MAP_USERS_TAB;
  api._state.summary = [{ college: "A", user_count: 1, role_mix: { Faculty: 1 } }];
  api._state.nudges = { A: { last_nudged_at: "2026-06-30T12:00:00Z", last_nudged_by: "rev@x.edu" } };
  const root = w.document.getElementById("map-users-root");
  api.render(root);
  check("render: last-nudged line shown for a nudged college",
    /last nudged 2026-06-30/.test(root.innerHTML) && root.innerHTML.indexOf("rev@x.edu") >= 0);
})();

// render: the 📣 nudge button shows ONLY when signed in
(function () {
  const logged = makeWin({ teamPass: "p" });
  logged.CPL_MAP_USERS_TAB._state.summary = [{ college: "A", user_count: 1, role_mix: { Faculty: 1 } }];
  const r1 = logged.document.getElementById("map-users-root");
  logged.CPL_MAP_USERS_TAB.render(r1);
  check("render: nudge button present when signed in", /data-nudge="A"/.test(r1.innerHTML));

  const out = makeWin();
  out.CPL_MAP_USERS_TAB._state.summary = [{ college: "A", user_count: 1, role_mix: { Faculty: 1 } }];
  const r2 = out.document.getElementById("map-users-root");
  out.CPL_MAP_USERS_TAB.render(r2);
  check("render: no nudge button when logged out", !/data-nudge=/.test(r2.innerHTML));
})();

// ── Session 120: the student-contact worklist ──
// The failure this guards: proposing a contact the college did NOT designate.
// Local governance means the cascade may only ever surface the college's own
// people; anything else has to be an ASK. A regression here is not cosmetic —
// it would put words in a college's mouth in an email we send on their behalf.
(function () {
  const GAPS = [
    // proposable, from the college's own CPL Coordinator designation
    { college: "Alpha College", college_kind: "college", has_student_contact: false,
      proposed_source: "CPL Coordinator", proposed_name: "Pat Vega",
      proposed_email: "pat@alpha.edu", needs_ask: false, ask_reason: null,
      landing_page_url: "https://map.example/alpha", active_users: 4 },
    // CPL Assistant rung — MAP has no name column for it, so name is null
    { college: "Beta College", college_kind: "college", has_student_contact: false,
      proposed_source: "CPL Assistant", proposed_name: null,
      proposed_email: "asst@beta.edu", needs_ask: false, ask_reason: null,
      landing_page_url: null, active_users: 2 },
    // leadership-only → must be ASKED, never defaulted to the VP
    { college: "Gamma College", college_kind: "college", has_student_contact: false,
      proposed_source: null, proposed_name: null, proposed_email: null,
      needs_ask: true, ask_reason: "leadership only",
      landing_page_url: "https://map.example/gamma", active_users: 3 },
    // already fine — must NOT appear on the worklist
    { college: "Delta College", college_kind: "college", has_student_contact: true,
      proposed_source: null, proposed_email: null, needs_ask: false },
    // sandbox entry — must NOT appear on a list a human is going to work
    { college: "Testing College", college_kind: "test", has_student_contact: false,
      proposed_source: "CPL Coordinator", proposed_name: "Nobody",
      proposed_email: "x@test.edu", needs_ask: false },
  ];
  const w = makeWin({ teamPass: "p" });
  const T = w.CPL_MAP_USERS_TAB;
  T._state.gaps = GAPS;

  const rows = T._gapRows();
  check("gaps: only colleges MISSING a contact are listed",
    rows.every((g) => g.has_student_contact === false));
  check("gaps: colleges that already have a contact are excluded",
    !rows.some((g) => g.college === "Delta College"));
  check("gaps: sandbox/test entries excluded from the worklist",
    !rows.some((g) => g.college_kind === "test"));
  check("gaps: the three real gap colleges are listed", rows.length === 3);

  const html = T._gapsHtml();
  check("gaps html: proposal shows the person AND why they were picked",
    /Pat Vega/.test(html) && /CPL Coordinator/.test(html));
  check("gaps html: CPL Assistant rung renders without a name",
    /asst@beta\.edu/.test(html));
  check("gaps html: leadership-only college is in the ASK section, not proposed",
    /Must be asked/.test(html) && /leadership only/.test(html));
  // The leadership-only college must carry NO proposed address anywhere — the
  // prose does mention vice presidents (explaining why we won't default to one),
  // so assert on the absence of a routable proposal, not on the word.
  check("gaps html: the leadership-only college gets no proposed address",
    /Gamma College/.test(html) && !/@gamma\.edu/.test(html));
  check("gaps html: says the proposal comes from the college's own designation",
    /already designated in MAP/.test(html));
  check("gaps html: states MAP has no write API (nothing here edits MAP)",
    /no write API/i.test(html));

  // The email is the artifact that actually reaches a college — check its claims.
  const gap = GAPS[0];
  const mail = decodeURIComponent(
    T._buildContactMailto(gap, [{ label: "VPAA", name: "Dana Kim", email: "vpaa@alpha.edu" }],
      "https://map.example/alpha"));
  check("contact email: names the proposed person + their MAP role",
    /Pat Vega/.test(mail) && /CPL Coordinator/.test(mail));
  check("contact email: says we are NOT choosing someone new",
    /not choosing someone new/i.test(mail));
  check("contact email: says the choice is the college's",
    /your call|entirely your/i.test(mail));
  check("contact email: explains the student-facing consequence",
    /does not reach anyone/i.test(mail));
  check("contact email: carries the MAP team help contact",
    /MAP@rccd\.edu/.test(mail));
  check("contact email: semicolon-delimited recipients (Outlook rejects commas)",
    !/^mailto:[^?]*,/.test(T._buildContactMailto(gap,
      [{ label: "A", name: "", email: "a@x.edu" }, { label: "B", name: "", email: "b@x.edu" }], "")));

  // The ask variant must not invent a person.
  const askMail = decodeURIComponent(T._buildContactMailto(GAPS[2], [], "https://map.example/gamma"));
  check("ask email: asks for a name instead of proposing one",
    /Please reply with the name/.test(askMail) && !/WHAT WE PROPOSE/.test(askMail));

  // Fallbacks must never masquerade as a MAP designation, and must always show
  // WHERE they came from — a curator's name, or the page. Displaying the address
  // without its provenance is the failure mode worth a test.
  const FB = T._FALLBACK_CONTACTS;
  const keys = Object.keys(FB);
  check("fallbacks: every entry declares a provenance",
    keys.every((k) => FB[k].via === "curator" || FB[k].via === "web" || FB[k].via === "search"));
  check("fallbacks: every web-sourced entry carries a source URL",
    keys.filter((k) => FB[k].via === "web").every((k) => /^https:\/\//.test(FB[k].source)));
  // A "search" row's ONLY value is the page a human still has to open, so the
  // source URL is not optional decoration here — it is the entire deliverable.
  check("fallbacks: every search-sourced entry carries the page to confirm",
    keys.filter((k) => FB[k].via === "search").every((k) => /^https:\/\//.test(FB[k].source)));
  check("fallbacks: every search-sourced entry says why it is unconfirmed",
    keys.filter((k) => FB[k].via === "search").every((k) => !!FB[k].note));
  check("fallbacks: every curator entry records who supplied it",
    keys.filter((k) => FB[k].via === "curator").every((k) => !!FB[k].by));
  check("fallbacks: every listed contact has a real address",
    keys.every((k) => (FB[k].contacts || []).every((c) => /.+@.+\..+/.test(c.email))));
  check("fallbacks: no mental-health/wellness inbox used as a CPL contact",
    keys.every((k) => (FB[k].contacts || []).every(
      (c) => !/bewell|be-well|wellness|mentalhealth/i.test(c.email))));
  // SOURCING RULE — Jessica (MAP team), 2026-08-05. This supersedes the stricter
  // "department inboxes only" rule I set for myself: she is the domain expert and
  // the distinction she drew is sharper. A named INDIVIDUAL is fine when they are
  // *the* designated contact on the counseling page; what's forbidden is picking
  // one name off a list of all counselors (those stay blank), and an inbox for a
  // different department is fine when the counseling page directs you there.
  //
  // The enforceable proxy: anything that isn't an obvious department inbox must
  // carry a `note` saying why it's there. That's what stops a future contributor
  // quietly pasting in a counselor's address.
  check("fallbacks: a non-department address is justified in a note",
    keys.filter((k) => FB[k].via === "web").every((k) =>
      (FB[k].contacts || []).every((c) => {
        const local = c.email.split("@")[0].toLowerCase();
        // "couns" not "counsel" — real inboxes abbreviate (SWCCounsCenter@swccd.edu)
        const isDeptInbox = /couns|advis|success|student|welcome|preguntas|admissions|records/.test(local);
        return isDeptInbox || !!FB[k].note;
      })));
  check("fallbacks: colleges that publish only a counselor LIST are left blank",
    (FB["Coalinga College"].contacts || []).length === 0
      && (FB["Laney College"].contacts || []).length === 0);
  check("fallbacks: a college may carry more than one contact",
    (FB["Gavilan College"].contacts || []).length === 2);

  const curCell = T._fallbackCell("Gavilan College");
  check("fallback cell: curator-supplied shows who gave it", /[Ss]upplied by Jessica/.test(curCell));
  check("fallback cell: a curator who cited a source shows BOTH",
    /[Ss]upplied by Jessica/.test(curCell) && /their source/.test(curCell)
      && /counseling_team\.php/.test(curCell));
  check("fallback cell: curator-supplied says it is NOT a MAP designation",
    /not a MAP designation/.test(curCell));
  check("fallback cell: renders both Gavilan contacts",
    /jterry@gavilan\.edu/.test(curCell) && /dstuckey@gavilan\.edu/.test(curCell));
  const webCell = T._fallbackCell("Hartnell College");
  check("fallback cell: web-sourced links its source and says to verify",
    /from their website/.test(webCell) && /verify before use/.test(webCell));
  check("fallback cell: unknown college is honest about not being looked up",
    /not looked up/.test(T._fallbackCell("Nowhere College")));

  const csv = T._gapsCsv();
  check("gaps csv: header + one line per real gap college", csv.split("\n").length === 4);
  check("gaps csv: quotes are escaped", /^"College"/.test(csv));
})();

// The contact DIRECTORY lens (Jessica's ask). Built as a live lens rather than a
// handed-over spreadsheet, because an export is a photograph that starts aging
// the moment it's sent. Guards the properties a person working from it depends on:
// a blank must mean "MAP holds nothing", never "we silently dropped it", and the
// export must carry the provenance of the web-sourced column.
(function () {
  const w = makeWin({ teamPass: "p" });
  const T = w.CPL_MAP_USERS_TAB;
  T._state.gaps = [
    { college: "Zeta College", college_kind: "college", has_student_contact: true,
      primary_contact: "Ada Reyes", primary_contact_email: "ada@zeta.edu",
      cpl_assistant_email: "cplasst@zeta.edu" },
    { college: "Alpha College", college_kind: "college", has_student_contact: false,
      primary_contact: null, primary_contact_email: null, cpl_assistant_email: null },
    { college: "Hartnell College", college_kind: "college", has_student_contact: false,
      primary_contact: null, primary_contact_email: null, cpl_assistant_email: null },
    { college: "Testing College", college_kind: "test", has_student_contact: false,
      primary_contact: "X", primary_contact_email: "x@t.edu", cpl_assistant_email: null },
  ];

  const rows = T._contactRows();
  check("directory: sandbox entries excluded", !rows.some((r) => r.college_kind === "test"));
  check("directory: sorted A–Z so a human can find a college",
    rows[0].college === "Alpha College" && rows[rows.length - 1].college === "Zeta College");
  check("directory: includes colleges that already HAVE contacts (it's a directory, not a gap list)",
    rows.some((r) => r.college === "Zeta College"));

  const html = T._contactsHtml();
  check("directory: renders all five columns", /Primary contact<\/th>/.test(html)
    && /Primary contact email<\/th>/.test(html) && /CPL Assistant email<\/th>/.test(html)
    && /Counseling email/.test(html));
  check("directory: a populated college shows its values",
    /Ada Reyes/.test(html) && /cplasst@zeta\.edu/.test(html));
  check("directory: says plainly that blank means MAP has nothing on file",
    /Blank means MAP has nothing on file/.test(html));
  check("directory: web-sourced counseling email carries its source link",
    /Counseling@Hartnell\.edu/.test(html) && /hartnell\.edu/.test(html));
  check("directory: offers the export", /data-dir-csv/.test(html));

  const csv = T._contactsCsv();
  const lines = csv.split("\r\n");
  check("csv: one header + one row per real college", lines.length === 4);
  check("csv: starts with a BOM so Excel reads accented college names correctly",
    csv.charCodeAt(0) === 0xfeff);
  check("csv: header names Jessica's columns in order",
    /"College","Primary contact name","Primary contact email","CPL Assistant email","CPL contact title","CPL contact name","CPL contact email","CPL webpage URL"/.test(csv)
      && /"Counseling email"/.test(csv));
  check("csv: carries the counseling source URL, so a reader can verify it",
    /hartnell\.edu\/support\/counseling/.test(csv));
  check("csv: labels whether a counseling email came from the team or a website",
    /college website/.test(csv));
  check("csv: an empty MAP field exports as empty, never as a placeholder",
    /"Alpha College","","",""/.test(csv));
})();

// Open figures (December 31, 2026): one that counts some of the list filters it, says it is in use, and lets go on the second press.
(function () {
  const w = makeWin({ teamPass: "p" }), T = w.CPL_MAP_USERS_TAB, r = w.document.getElementById("map-users-root");
  const g = (college, more) => Object.assign({ college: college, college_kind: "college", has_student_contact: false }, more);
  T._state.summary = [];
  T._state.gaps = [g("Alpha College", { proposed_source: "CPL Coordinator", proposed_name: "Pat Vega", proposed_email: "pvega@alpha.edu" }),
    g("Hartnell College", { needs_ask: true, ask_reason: "leadership only" }),
    g("Zeta College", { has_student_contact: true, primary_contact_email: "ada@zeta.edu", cpl_assistant_email: "asst@zeta.edu" })];
  const fig = (l) => [...r.querySelectorAll(".cpl-figs > *")].filter((f) => f.querySelector(".l").textContent === l).pop();   // the lens's own row stands last
  const n = (l) => Number(fig(l).querySelector(".n").textContent), inUse = () => [...r.querySelectorAll('[data-fig][aria-pressed="true"]')].map((f) => f.querySelector(".l").textContent).join();
  const names = () => [...r.querySelectorAll(".mapu-scroll:not([hidden]) tbody tr")].map((tr) => tr.cells[0].textContent.split(" ")[0]).join();
  T._state.lens = "gaps"; T.render(r);
  check("figures, no student contact: open, no box, none in use, and the figure for the whole list is text", !/\.mapu-stat/.test(SRC)
    && fig("No student contact").tagName === "DIV" && fig("Must be asked").tagName === "BUTTON" && inUse() === "" && names() === "Alpha,Hartnell");
  fig("Must be asked").click();
  check("figures: ⭐ Must be asked lists just those colleges, says it is in use and keeps the focus", inUse() === "Must be asked" && names() === "Hartnell"
    && w.document.activeElement === fig("Must be asked"));
  fig("Have a proposal").click();
  check("figures: another takes over", inUse() === "Have a proposal" && names() === "Alpha");
  fig("Have a proposal").click();
  check("figures: ⭐ a second press lets go", inUse() === "" && names() === "Alpha,Hartnell");
  fig("Must be asked").click();
  r.querySelector('[data-lens="contacts"]').click();
  check("figures, directory: a new view opens with none in use", inUse() === "" && names() === "Alpha,Hartnell,Zeta" && fig("Colleges").tagName === "DIV");
  const each = ["Primary contact email", "CPL Assistant email", "Counseling inbox verified", "Proposed for MAP"].map((l) => { fig(l).click(); return n(l) + ":" + names() + ":" + (inUse() === l); });
  check("figures, directory: ⭐ each lists the colleges it counts", each.join(" ") === "1:Zeta:true 1:Zeta:true 1:Hartnell:true 1:Hartnell:true");
  const box = () => r.querySelector("[data-prop-only]");
  const ticked = box().checked, said = /1 of 3 colleges/.test(r.textContent), total = n("Colleges");
  fig("Proposed for MAP").click();
  check("figures, directory: the tick box and the figure say the same, and the total stays", ticked && said && total === 3 && !box().checked && names() === "Alpha,Hartnell,Zeta");
  fig("Primary contact email").click();
  w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: "dashboard" } })); T.render(r);
  check("figures: the filter lasts the visit, no longer", inUse() === "" && names() === "Alpha,Hartnell,Zeta");
})();

// Disciplines are PIPE-delimited in MAP, not comma-delimited (Session 120). The
// old comma-only split turned a 150-code value into one enormous table cell.
(function () {
  const w = makeWin({ teamPass: "p" });
  const d = w.CPL_MAP_USERS_TAB._discCell("MATH | ENGL | BIOL | CHEM");
  check("discCell: splits MAP's pipe-delimited disciplines", /4 disciplines/.test(d));
  check("discCell: full list kept in the title attribute", /MATH, ENGL, BIOL, CHEM/.test(d));
  check("discCell: still handles comma-delimited values",
    /3 disciplines/.test(w.CPL_MAP_USERS_TAB._discCell("A,B,C")));
  check("discCell: empty → em dash", w.CPL_MAP_USERS_TAB._discCell("") === "—");
})();

// The lens is reviewer-only — its data source is gated, so a logged-out visitor
// must not even be offered it.
(function () {
  const out = makeWin();
  out.CPL_MAP_USERS_TAB._state.summary = [{ college: "A", user_count: 1, role_mix: { Faculty: 1 } }];
  const r = out.document.getElementById("map-users-root");
  out.CPL_MAP_USERS_TAB.render(r);
  check("lens: hidden when logged out", !/data-lens=/.test(r.innerHTML));

  const inn = makeWin({ teamPass: "p" });
  inn.CPL_MAP_USERS_TAB._state.summary = [{ college: "A", user_count: 1, role_mix: { Faculty: 1 } }];
  const r2 = inn.document.getElementById("map-users-root");
  inn.CPL_MAP_USERS_TAB.render(r2);
  check("lens: offered when signed in", /data-lens="gaps"/.test(r2.innerHTML));
})();

// The CPL-page column must never cite one of OUR OWN MAP landing pages as the
// college's published CPL page. A web search for "<college> credit for prior
// learning" surfaces them near the top, so this is a live hazard, not theory.
(function () {
  const w = makeWin({ teamPass: "p" });
  const P = w.CPL_MAP_USERS_TAB._CPL_PAGES;
  const urls = Object.keys(P).map((k) => P[k].url).filter(Boolean);
  check("cpl page: never cites our own MAP landing pages as a college's CPL page",
    urls.every((u) => !/cpldashboardcccco\.azurewebsites\.net|cpl-landing-pages/.test(u)));
  check("cpl page: every entry records what kind of page was found",
    Object.keys(P).every((k) => P[k].kind === null || ["site", "catalog", "military"].indexOf(P[k].kind) >= 0));
  check("cpl page: an entry with no page found says so, rather than rendering blank",
    /no CPL page found/.test(w.CPL_MAP_USERS_TAB._cplPageCell("Allan Hancock College")));
  check("cpl page: a page whose contact could not be read says 'page, no contact'",
    /page, no contact/.test(w.CPL_MAP_USERS_TAB._cplPageCell("Chaffey College")));
  check("cpl page: an unchecked college is honest about being unchecked",
    /not looked up/.test(w.CPL_MAP_USERS_TAB._cplPageCell("Nowhere College")));
})();

// The ASCCC CPL Liaison column. Distinct from the CPL-page contact: the Senate
// asks each college to name a liaison, so where one exists it is a statewide
// designation rather than whatever is printed on a college webpage.
(function () {
  const w = makeWin({ teamPass: "p" });
  const T = w.CPL_MAP_USERS_TAB;
  const L = T._CPL_LIAISONS;
  check("liaison: every entry cites its ASCCC source",
    Object.keys(L).every((k) => /^https:\/\/(www\.)?asccc\.org/.test(L[k].source)));
  check("liaison: every person has a name", 
    Object.keys(L).every((k) => (L[k].people || []).every((p) => !!p.name)));
  check("liaison: a college can carry more than one",
    (L["Chaffey College"].people || []).length === 2);
  const cell = T._cplLiaisonCell("Chaffey College");
  check("liaison cell: shows both people and the ASCCC link",
    /Stephen Lux/.test(cell) && /Jin Liu/.test(cell) && /ASCCC/.test(cell));
  // asccc.org 403s automated fetches, so an empty cell means "not surfaced by a
  // search", NOT "this college has no liaison". Saying "none" would misrepresent
  // the Academic Senate.
  check("liaison cell: an unknown college says 'none surfaced', not 'none'",
    /none surfaced/.test(T._cplLiaisonCell("Nowhere College")));
})();

// ── Proposed fills for MAP (SkyWire, 2026-08-09) ────────────────────────────
// Sam: "the counseling contact is our best guess as to whom would serve as the
// best primary contact when the contact is blank" — offered as a TEMPORARY FILL
// the MAP team can adopt. Two properties carry the whole risk of the feature:
// a proposal must never appear where MAP already holds a designation, and it
// must never be renderable as though MAP made it.
(function () {
  const w = makeWin({ teamPass: "p" });
  const T = w.CPL_MAP_USERS_TAB;

  // 1. Never propose over a value MAP already holds.
  check("proposal: none when MAP already has a primary contact email",
    T._proposedFillFor({ college: "Gavilan College", primary_contact_email: "someone@map.edu" }) === null);

  // 2. Proposes where MAP is blank AND we settled on a contact.
  const g = T._proposedFillFor({ college: "Gavilan College", primary_contact_email: "" });
  check("proposal: offered where MAP is blank and we have a contact", !!g);
  check("proposal: carries the curator provenance, not just an address",
    !!g && g.meta.via === "curator" && g.meta.by === "Jessica");
  check("proposal: every proposed contact actually has an email",
    !!g && g.contacts.length > 0 && g.contacts.every((c) => !!c.email));

  // 3. The 15 blank-with-a-finding colleges yield NO proposal. Contra Costa is
  //    the sharp case: the only address its site publishes is a mental-health
  //    inbox, which was DELIBERATELY DECLINED for CPL routing. Declining it is
  //    precisely why the college is blank — a proposal here would undo that
  //    judgment silently.
  check("proposal: none for a blank-with-a-finding college",
    T._proposedFillFor({ college: "Contra Costa College", primary_contact_email: "" }) === null);
  check("proposal: none for LA Harbor either (personal-counseling inbox only)",
    T._proposedFillFor({ college: "Los Angeles Harbor College", primary_contact_email: "" }) === null);
  const cc = T._FALLBACK_CONTACTS["Contra Costa College"];
  check("the declined mental-health inbox is recorded as a finding, not an address",
    (cc.contacts || []).length === 0 && /deliberately not used/i.test(cc.note || ""));

  // 3b. A "search" row is a LEAD, not a proposal (Session 132). Its page was
  //     never opened — sessions are egress-blocked from college domains — so
  //     nobody has checked it against Jessica's rules, and the specific thing
  //     those rules catch (a wellness inbox published as the counselling
  //     contact) is exactly what a search snippet hides. Proposing one would
  //     launder "we could not check this" into "we suggest you adopt it".
  check("proposal: none for a search-sourced candidate, however good it looks",
    T._proposedFillFor({ college: "Citrus College", primary_contact_email: "" }) === null);
  // POSITIVE CONTROL for the line above: prove the null is the TIER refusing,
  // not an empty contact list. Without this, deleting the Citrus entry entirely
  // would still pass the assertion.
  const citrus = T._FALLBACK_CONTACTS["Citrus College"];
  check("…and that refusal is about provenance: the candidate DOES carry an address",
    !!citrus && citrus.via === "search"
    && (citrus.contacts || []).some((c) => /.+@.+\..+/.test(c.email)));
  // POSITIVE CONTROL for the branch itself: a web-sourced row must still
  // propose, so the new `via === "search"` guard cannot have swallowed everything.
  const webKey = Object.keys(T._FALLBACK_CONTACTS).find((k) =>
    T._FALLBACK_CONTACTS[k].via === "web"
    && (T._FALLBACK_CONTACTS[k].contacts || []).some((c) => c.email));
  check("…while a web-sourced row still proposes (the guard is not a blanket off-switch)",
    !!webKey && !!T._proposedFillFor({ college: webKey, primary_contact_email: "" }));

  // 4. Unknown college → no proposal, no throw.
  check("proposal: unknown college yields null rather than throwing",
    T._proposedFillFor({ college: "Nowhere College", primary_contact_email: "" }) === null);

  // 5. The handover export carries the evidence, not just addresses. A list of
  //    emails with no provenance is not something the MAP team should act on.
  //    Seed real state first — an unloaded tab emits a header-only CSV, and the
  //    row assertions below would then pass without ever being exercised.
  T._state.gaps = [
    { college: "Gavilan College", college_kind: "college", primary_contact_email: "" },
    { college: "Contra Costa College", college_kind: "college", primary_contact_email: "" },
    { college: "Butte College", college_kind: "college", primary_contact_email: "already@set.edu" },
  ];
  const csv = T._proposalsCsv();
  check("handover CSV is exercised (has at least one data row)",
    csv.split("\n").length > 1);
  check("handover CSV includes the college whose MAP field is blank",
    csv.indexOf("Gavilan College") >= 0);
  check("handover CSV excludes a college MAP already has a contact for",
    csv.indexOf("Butte College") < 0);
  const head = csv.split("\n")[0];
  ["College", "Proposed primary contact email", "Where it came from", "Source URL", "Decision (MAP team)"]
    .forEach((col) => check("handover CSV has a '" + col + "' column", head.indexOf(col) >= 0));
  check("handover CSV states MAP currently holds nothing",
    /\(nothing — this field is blank in MAP\)/.test(csv));
  check("handover CSV never claims a proposal is a MAP designation",
    !/MAP designation/i.test(csv));
  // Declined colleges must not appear in the handover list at all.
  check("handover CSV excludes the declined mental-health-inbox colleges",
    csv.indexOf("Contra Costa College") < 0 && csv.indexOf("Los Angeles Harbor College") < 0);
})();

// The landing pages' contacts beside the MAP users (Sam, 2026-10-31: "add the
// college landing page college contacts and title they list on their landing
// page to the MAP users table so the MAP team have one stop shopping ... It will
// also help the MAP team know what user roles they need to add").
const landingDone = (async function () {
  const rows = [
    { college: "Coalinga College", contact_title: "Evaluator", contact_name: "Mg <Swarts>", contact_email: "mg@whccd.edu",
      contact_order: 5, synced_at: "2026-10-31T13:05:00Z", map_users: [{ role: "Ambassador", status: "Active", college: "Coalinga College" }] },
    { college: "Coalinga College", contact_title: "School Certifying Official", contact_name: "Maria Drappo", contact_email: "",
      contact_order: 4, synced_at: "2026-10-31T13:05:00Z", map_users: [] },
    { college: "Coalinga College", contact_title: "Veteran Rep/Counselor", contact_name: "Jon Endicott", contact_email: "jon@whccd.edu",
      contact_order: 2, synced_at: "2026-10-31T13:05:00Z", map_users: [{ role: "Initiator", status: "Inactive", college: "Lemoore College" }] }
  ];
  const out = makeWin();
  await out.CPL_MAP_USERS_TAB._loadLanding();
  check("landing: signed out, no read and no column", out.CPL_MAP_USERS_TAB._state.landing === null && !out.__lastFetch
    && out.CPL_MAP_USERS_TAB._landingHtml("Coalinga College") === "");
  const w = makeWin({ teamPass: "open-sesame", fetchData: rows });
  const api = w.CPL_MAP_USERS_TAB;
  await api._loadLanding();
  check("landing: signed in, the gated roster RPC is read with the sign-in headers",
    /\/rpc\/map_landing_contacts_roster$/.test(w.__lastFetch.url) && w.__lastFetch.init.method === "POST"
      && w.__lastFetch.init.headers["x-team-pass"] === "open-sesame");
  check("landing: the cell counts who is listed and who is not a MAP user",
    /^3 listed, <span class="mapu-notmap">1 not MAP user<\/span>$/.test(api._landingCell("Coalinga College"))
      && /None listed/.test(api._landingCell("Nowhere College")));
  const html = api._landingHtml("Coalinga College");
  check("landing: the drawer lists the landing page's title, name, email and MAP user, escaped",
    /On the landing page/.test(html) && /Title on the landing page/.test(html) && /<th scope="col">MAP user<\/th>/.test(html)
      && /Evaluator<\/td><td>Mg &lt;Swarts&gt;<\/td><td>mg@whccd\.edu<\/td><td>Ambassador<\/td>/.test(html) && html.indexOf("<Swarts>") < 0);
  check("landing: a person with no MAP user record says so, the role to add",
    /Maria Drappo<\/td><td>—<\/td><td><span class="mapu-notmap">Not a MAP user<\/span>/.test(html));
  check("landing: another college's or an inactive MAP user row says which",
    /Initiator \(inactive\), Lemoore College/.test(html) && /read /.test(html));
})();

// ── report ──
landingDone.catch(function (e) { check("landing block ran: " + e, false); }).then(function () {
let failed = 0;
for (const [name, ok] of results) { console.log((ok ? "PASS " : "FAIL ") + name); if (!ok) failed++; }
console.log("\n" + (results.length - failed) + "/" + results.length + " passed");
process.exit(failed ? 1 : 0);
});

