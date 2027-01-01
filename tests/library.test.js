// Library tab — one record per deck, film and document, linking to where the file lives.
//
// Sam, 2026-10-05: "I think I may need a COBI tab to store and retrieve artifacts like
// this ppt and video". He approved the mockup and ruled: build it; files live in the
// team Drive (CPLLibrary, drafts in its Drafts folder); nothing goes into a repo but
// the source that rebuilds it. These checks guard what the tab can get wrong:
//   - without the team phrase it fetches nothing and paints no count;
//   - a failed read names its table and paints no count;
//   - Needs attention is computed from the record (not filed, a public file with no
//     audience, figures to refresh), and a not-filed piece offers File it, never Open;
//   - every write carries the team phrase, names who made it, and never deletes:
//     Retire asks first, then sets retired_at;
//   - a record holds a link, never bytes (no Storage call);
//   - tokens (no raw hex), words (no glyphs), American spelling;
//   - a private window (localStorage throws) still renders;
//   - Changes to make (Sam, 2026-10-25): a reader's comments on a piece save on
//     the record, list it under Needs attention, and Copy the request hands over
//     the paste that rebuilds it from its source and keeps its link;
//   - Regenerate (Sam, 2026-10-26), now Revise and remediate from the one box (Sam,
//     2026-10-29): every record offers it; the box saves what to change, the documents
//     to work from (a link, or a file's words read here) and the request, the card shows
//     where the request stands, and a public copy holds until Replace the public copy;
//   - File it on a brief's card moves it to Draft and dates it (Sam, 2026-10-27);
//   - Start a piece saves a Requested record with its brief, In development shows
//     it at its step and keeps it out of the register and out of Not filed, and
//     Copy the brief hands over the whole paste, filer command included.
//
// Run from repo root: `npm test` (or `node tests/library.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const { makePdf } = require("./pdf_fixture.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const pending = [];
function block(label, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === "function") {
      pending.push(r.catch(function (e) { check(label + " — driver threw: " + (e && e.message), false); }));
    }
  } catch (e) { check(label + " — driver threw: " + (e && e.message), false); }
}

const SRC = fs.readFileSync("library.js", "utf8");
const DASH = fs.readFileSync("CPL_Dashboard.html", "utf8");
const INDEX = fs.readFileSync("index.html", "utf8");
const NAV = fs.readFileSync("nav_groups.js", "utf8");
const SQL = fs.readFileSync("kb/supabase_cpl_library.sql", "utf8");

const ROWS = [
  { id: "a1", slug: "noncredit-summit-cpl-slides", title: "Noncredit Summit CPL slides", kind: "deck",
    occasion: "Vision 2030 Noncredit Summit", made_on: "2026-10-05", version: "1", summary: "Five CPL slides",
    extent: "5 slides", file_type: "pptx", status: "draft", seen_by: null, home: "not_filed", url: null,
    refresh_note: "students served, the week of the summit", versions: [] },
  { id: "a2", slug: "noncredit-summit-in-motion", title: "Noncredit Summit in Motion", kind: "film",
    occasion: "Vision 2030 Noncredit Summit", made_on: "2026-10-05", version: "v1", summary: "Two cuts",
    extent: "1:41 and 3:08", file_type: "mp4", status: "draft", seen_by: null, home: "public_repo",
    url: "https://github.com/CPL-Initiative/cpl-project-tracker/blob/f5d45ad/prototype/noncredit_video/a.mp4",
    poster: "library/posters/noncredit-summit-in-motion.jpg", refresh_note: null,
    versions: [{ label: "Music cut, v1", date: "2026-10-05", size: "1:41", status: "Draft", url: "https://github.com/x/y.mp4" }] },
  { id: "a3", slug: "cpl-funding-in-motion", title: "CPL Funding in Motion", kind: "film",
    occasion: "2026–2028 Implementation Funding explainer", made_on: "2026-09-30", version: "4 cuts",
    status: "approved", seen_by: "colleges", home: "public_repo", url: "https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/f.mp4",
    versions: [] },
  { id: "a4", slug: "keynote-2025", title: "Sonya Christian, Noncredit Summit keynote", kind: "document",
    occasion: "Vision 2030 Noncredit Summit", made_on: "2025-10-09", status: "presented", seen_by: null,
    home: "drive", url: "https://drive.google.com/file/d/abc/view", file_type: "pdf", versions: [] },
  { id: "a5", slug: "bog-update", title: "Update to the Board of Governors", kind: "deck",
    occasion: "Board of Governors, July 2026", made_on: "2026-07-16", status: null, seen_by: null,
    home: "public_repo", url: "https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/presentations/b.pptx",
    extent: "12 slides", file_type: "pptx", versions: [] }
];

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)); } });
}

function loadModule(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root">Loading</div></body></html>',
    { url: "https://example.org/#library/cards", runScripts: "dangerously" });
  const w = dom.window;
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  const calls = [];
  w.fetch = function (url, init) {
    // The Team Library hero reads the public My CPL Story page for its photos; it is not a Library data read.
    if (/my-cpl-story\/index\.html/.test(String(url))) return response(404, null);
    calls.push({ url: String(url), init: init || {} });
    return opts.fetch ? opts.fetch(String(url), init || {}) : response(200, ROWS);
  };
  if (opts.noStorage) {
    Object.defineProperty(w, "localStorage", { get: function () { throw new Error("SecurityError"); } });
  } else if (opts.phrase) {
    w.localStorage.setItem("cpl_team_pass", opts.phrase);
    if (opts.author) w.localStorage.setItem("cpl_library_author", opts.author);
  }
  if (opts.reviewer) {
    w.CPL_REVIEWER_SIGNIN = { getSession: function () { return { access_token: opts.reviewer, email: "reviewer@example.org" }; } };
  }
  if (opts.tabs) w.CPL_TABS = { current: function () { return opts.tabs; } };
  if (opts.banner === "real") w.eval(fs.readFileSync("team_phrase.js", "utf8"));
  else if (opts.banner) {
    w.CPL_TEAM_PHRASE = { lockedBanner: function (o) {
      const d = w.document.createElement("div"); d.setAttribute("data-tp-locked", ""); d.textContent = "Locked: " + o.what; return d; } };
  }
  const s = w.document.createElement("script");
  s.textContent = SRC;
  w.document.body.appendChild(s);
  return { w, calls, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}
function settle() { return new Promise(function (r) { setTimeout(r, 0); }).then(function () { return new Promise(function (r) { setTimeout(r, 0); }); }); }
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }
// One door (Sam, 2026-12-12): no Remediate purpose; Kind: Keep the original file type remediates the file itself.
function keepKind(doc) { doc.getElementById("ls-kind").value = "keep"; }
function offersKeep(doc) {
  const k = doc.getElementById("ls-kind");
  return !doc.getElementById("lc-use-remediate") && !!k && !!k.querySelector('option[value="keep"]') && !doc.getElementById("lc-use-asis");
}
// Edit the record lives in a card's Details (Version 22, Sam 2026-11-05); an In development card keeps its own.
function openEdit(m, id) {
  if (!m.root.querySelector('[data-edittop="' + id + '"]')) click(m.w, m.root.querySelector('[data-toggle="' + id + '"]'));
  click(m.w, m.root.querySelector('[data-edittop="' + id + '"]'));
}
// The one panel (Create or Remediate a Document) opens the filing form for a pasted link; a new piece's fields sit in
// the panel itself and Start saves it (Sam, 2026-11-06: "simplify and clean this up").
function openAdd(m, url) {
  const d = m.w.document; d.getElementById("lc-link").value = url || "https://example.org/a-piece";
  click(m.w, d.getElementById("lib-go"));
}
function openStart(m, instr) {
  const d = m.w.document; d.getElementById("lc-instr").value = instr || "A visual";
}
function go(m) { click(m.w, m.w.document.getElementById("lib-go")); }

// ── (1) Wiring, Rule 4, the schema's posture ─────────────────────────────
block("(1)", function () {
  check("(1) both HTMLs are byte-identical", DASH === INDEX, "Rule 4");
  ['data-tab="library"', 'id="library-root"', "onActivate('library'", "loadScript('library.js', 'CPL_LIBRARY'"].forEach(function (f) {
    check("(1) the shell carries " + f, DASH.indexOf(f) >= 0);
  });
  check("(1) the Library sits in the team tools group, and the Knowledge Base tab is gone (folded into it, S459)", /'team-phrases', 'library'/.test(NAV) && !/'knowledge-base'/.test(NAV));
  check("(1) RLS gates read, insert and update on the team phrase or a reviewer",
    (SQL.match(/team_pass_ok\(\) or public\.is_allowed_reviewer\(\)/g) || []).length >= 5);
  check("(1) no delete policy, and delete is revoked", !/for delete/i.test(SQL) && /revoke delete on public\.cpl_library from anon, authenticated/.test(SQL));
  check("(1) every edit files the prior row in history", /after update on public\.cpl_library/.test(SQL) && /to_jsonb\(old\)/.test(SQL));
  check("(1) a filed row has a link and an unfiled one has none", /\(home = 'not_filed'\) = \(url is null\)/.test(SQL));
});

// ── (2) Locked: no phrase, no fetch, no count ────────────────────────────
block("(2)", function () {
  const m = loadModule({ banner: true });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    check("(2) without the phrase the tab fetches nothing", m.calls.length === 0, JSON.stringify(m.calls));
    check("(2) it shows the team-phrase banner", !!m.root.querySelector("[data-tp-locked]") && /Locked: The Library/.test(m.root.textContent));
    check("(2) and paints no count", !/pieces|not filed/.test(m.root.textContent), m.root.textContent);
    const real = loadModule({ banner: "real" });
    return Promise.resolve(real.M.activate()).then(settle).then(function () {
      const lock = real.root.querySelector("[data-tp-locked]"), says = lock && lock.textContent.replace(/\s+/g, " ").trim();
      check("(2) ⭐ on the real banner it says who to ask and keeps the box, and the line that points to the same box elsewhere goes",
        !!lock && /^The Library stays hidden until you unlock it with the team phrase\. Ask a teammate who already has the phrase\./.test(says)
          && !!lock.querySelector("input") && /Unlock$/.test(says) && !/same box|Account|About/.test(says), says);
    });
  });
});

// ── (2b) A reviewer sign-in alone opens the Library (Sam, 2026-12-08 4:45 PM PT) ──
block("(2b)", function () {
  const m = loadModule({ banner: true, reviewer: "rr.ee.vv", tabs: "library" });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const c = m.calls.filter(function (x) { return /\/rest\/v1\/cpl_library\?/.test(x.url); })[0] || { init: {} };
    check("(2b) a reviewer token with no team phrase reads cpl_library", !!c.url, JSON.stringify(m.calls.map(function (x) { return x.url; })));
    check("(2b) the read sends the reviewer sign-in as Authorization, and no x-team-pass",
      c.init.headers && c.init.headers.Authorization === "Bearer rr.ee.vv" && !("x-team-pass" in c.init.headers), JSON.stringify(c.init.headers));
    check("(2b) it shows the records, not the lock", !m.root.querySelector("[data-tp-locked]") && m.root.querySelectorAll(".lib-item").length === 5, m.root.textContent.slice(0, 300));
  });
});
block("(2c)", function () {
  // Locked, then a reviewer signs in while the Library is on screen: the tab re-reads with no reload.
  const m = loadModule({ banner: true, tabs: "library" });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    check("(2c) it starts locked", !!m.root.querySelector("[data-tp-locked]") && m.calls.length === 0);
    m.w.CPL_REVIEWER_SIGNIN = { getSession: function () { return { access_token: "rr.ee.vv" }; } };
    m.w.dispatchEvent(new m.w.CustomEvent("cpl-session-changed", { detail: { signedIn: true } }));
    return settle();
  }).then(function () {
    check("(2c) a sign-in while on the tab opens it without a reload", !m.root.querySelector("[data-tp-locked]") &&
      m.calls.some(function (x) { return /\/rest\/v1\/cpl_library\?/.test(x.url) && x.init.headers.Authorization === "Bearer rr.ee.vv"; }), m.root.textContent.slice(0, 300));
    const n = m.calls.length;
    m.w.dispatchEvent(new m.w.CustomEvent("cpl-session-changed", { detail: { signedIn: true } }));
    return settle().then(function () {
      check("(2c) a later token refresh does not re-read", m.calls.length === n, m.calls.length + " vs " + n);
    });
  });
});
block("(2d)", function () {
  const writes = [];
  const m = loadModule({ reviewer: "rr.ee.vv", tabs: "library", fetch: function (url, init) {
    if (init && init.method) { writes.push({ url: url, init: init }); return response(201, [{}]); }
    return response(200, ROWS);
  } });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    openAdd(m);
    const doc = m.w.document;
    doc.getElementById("la-url").value = "https://drive.google.com/file/d/xyz/view";
    doc.getElementById("la-title").value = "Summit deck, version 2";
    doc.getElementById("la-kind").value = "deck";
    doc.getElementById("la-by").value = "Sam";
    doc.getElementById("lib-addform").dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    return settle();
  }).then(function () {
    const w0 = writes[0] || { init: { headers: {} } };
    check("(2d) a write by a signed-in reviewer with no phrase carries the reviewer sign-in",
      w0.init.method === "POST" && w0.init.headers.Authorization === "Bearer rr.ee.vv" && !("x-team-pass" in w0.init.headers), JSON.stringify(w0.init));
  });
});

// ── (3) Read and render ──────────────────────────────────────────────────
block("(3)", function () {
  const m = loadModule({ phrase: "open-sesame", author: "Sam" });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const c = m.calls[0] || { init: {} };
    check("(3) reads cpl_library, live rows only", /\/rest\/v1\/cpl_library\?/.test(c.url) && /retired_at=is\.null/.test(c.url), c.url);
    check("(3) the read carries the team phrase", c.init.headers && c.init.headers["x-team-pass"] === "open-sesame");
    const t = m.root.textContent;
    check("(3) the count line counts every piece in one number (Sam's mock, 2026-12-02)", /5 pieces/.test(t) && !/across 3 occasions/.test(t), t.slice(0, 600));
    check("(3) Needs attention counts not filed", /1\s*not filed/.test(t));
    check("(3) a public file with no audience is counted, a public one cleared for colleges is not",
      /2\s*public files with no audience set/.test(t), t.slice(0, 800));
    check("(3) changes to make are counted (the box held figures to refresh until S480)", /1\s*with changes to make/.test(t));
    const card = function (id) { return m.root.querySelector('#lib-t-' + id).closest("article"); };
    check("(3) a not-filed piece offers File it and no Open",
      !!card("a1").querySelector("[data-file]") && !card("a1").querySelector("a.lib-word"));
    const open = card("a4").querySelector('[data-baropen="a4"]');
    check("(3) a filed piece offers Open, which opens its Details in the section below (the Team Library mock, 2026-12-11)", !!open && open.tagName === "BUTTON" && /^Open/.test(open.textContent));
    check("(3) a film shows its title frame", !!card("a2").querySelector('img[src="library/posters/noncredit-summit-in-motion.jpg"]'));
    check("(3) an unset status and audience say Not set in words", /Status: Not set/.test(card("a5").textContent) && /Seen by: Not set/.test(card("a5").textContent));
    const groups = Array.prototype.map.call(m.root.querySelectorAll(".lib-group h2"), function (h) { return h.textContent; });
    check("(3) occasions are grouped, newest first", groups[0] === "Vision 2030 Noncredit Summit" && groups[groups.length - 1] === "Board of Governors, July 2026", JSON.stringify(groups));
    click(m.w, card("a2").querySelector("[data-toggle]"));
    const d = m.w.document.getElementById("lib-d-a2");
    check("(3) Details opens the record with its versions table", d && !d.hidden && !!d.querySelector('table th[scope="col"]') && /Music cut, v1/.test(d.textContent));
    check("(3) the versions table scrolls inside a labeled region", !!d.querySelector('.lib-vwrap[role="region"][aria-label]'));
    check("(3) who can open it now is read from where it lives", /tracker repo is public/.test(d.textContent));
  });
});

// ── (3b) Last modified first (Sam, 2026-11-05) ─────────────────────────────
block("(3b)", function () {
  const rows = JSON.parse(JSON.stringify(ROWS));
  // The oldest-made occasion was edited most recently, so it leads.
  const last = rows.filter(function (r) { return r.occasion === "Board of Governors, July 2026"; })[0];
  last.updated_at = "2026-11-05T01:00:00Z";
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function () { return response(200, rows); } });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const gs = Array.prototype.map.call(m.root.querySelectorAll(".lib-group h2"), function (h) { return h.textContent; });
    check("(3b) groups sort by the last modified piece, newest first", gs[0] === "Board of Governors, July 2026", JSON.stringify(gs));
  });
});

// ── (4) A failed read names its table and paints no count ────────────────
block("(4)", function () {
  const m = loadModule({ phrase: "p", fetch: function () { return response(500, "boom"); } });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const t = m.root.textContent;
    check("(4) the failure names cpl_library", /cpl_library/.test(t), t);
    check("(4) no count is painted", !/pieces|not filed|across/.test(t), t);
  });
});

// ── (5) Filters and search ───────────────────────────────────────────────
block("(5)", function () {
  const m = loadModule({ phrase: "p" });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    click(m.w, m.root.querySelector('[data-kind="film"]'));
    check("(5) Films shows only films", m.root.querySelectorAll(".lib-item").length === 2 && /Showing 2 of 5/.test(m.root.textContent));
    click(m.w, m.root.querySelector('[data-kind="all"]'));
    click(m.w, m.root.querySelector('[data-flag="not_filed"]'));
    check("(5) a Needs attention count filters to its pieces", m.root.querySelectorAll(".lib-item").length === 1);
    click(m.w, m.root.querySelector('[data-flag="not_filed"]'));
    const q = m.w.document.getElementById("lib-q");
    q.value = "summit "; q.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    const q2 = m.w.document.getElementById("lib-q");
    check("(5) typing a space keeps it and keeps the same box (the caret survives)", q2 === q && q2.value === "summit ");
    q.value = "summit motion"; q.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("(5) two words both have to match", m.root.querySelectorAll(".lib-item").length === 1 && /Showing 1 of 5/.test(m.root.textContent));
  });
});

// ── (6) Add, File it, Edit, Retire ───────────────────────────────────────
block("(6)", function () {
  const writes = [];
  const m = loadModule({ phrase: "p", author: "", fetch: function (url, init) {
    if (init && init.method) { writes.push({ url: url, init: init, body: JSON.parse(init.body) }); return response(201, [{}]); }
    return response(200, ROWS);
  } });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    openAdd(m);
    const doc = m.w.document;
    doc.getElementById("la-url").value = "https://drive.google.com/file/d/xyz/view";
    doc.getElementById("la-title").value = "Summit deck, version 2";
    doc.getElementById("la-kind").value = "deck";
    doc.getElementById("lib-addform").dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    check("(6) Add refuses without a name, and writes nothing", writes.length === 0 && /Add your name/.test(m.root.textContent));
    check("(6) the typed link survives that repaint", doc.getElementById("la-url").value === "https://drive.google.com/file/d/xyz/view");
    doc.getElementById("la-by").value = "Ashley";
    doc.getElementById("lib-addform").dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    return settle().then(function () {
      const w0 = writes[0] || { body: {}, init: { headers: {} } };
      check("(6) Add POSTs to cpl_library", w0.init.method === "POST" && /\/rest\/v1\/cpl_library$/.test(w0.url));
      check("(6) the write carries the team phrase", w0.init.headers["x-team-pass"] === "p");
      check("(6) a Drive link files as drive, with who added it", w0.body.home === "drive" && w0.body.added_by === "Ashley");
      check("(6) the slug fits the table's rule", /^[a-z0-9][a-z0-9-]{1,80}$/.test(w0.body.slug || ""), w0.body.slug);
      click(m.w, m.root.querySelector('[data-file="a1"]'));
      doc.getElementById("la-url").value = "https://drive.google.com/file/d/deck/view";
      doc.getElementById("lib-addform").dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
      return settle();
    }).then(function () {
      const w1 = writes[1] || { body: {}, init: {} };
      check("(6) File it PATCHes that one record with its link", w1.init.method === "PATCH" && /cpl_library\?id=eq\.a1$/.test(w1.url) &&
        w1.body.url === "https://drive.google.com/file/d/deck/view" && w1.body.home === "drive" && w1.body.updated_by === "Ashley");
      click(m.w, m.root.querySelector('[data-toggle="a5"]'));
      openEdit(m, "a5");
      doc.getElementById("le-seen").value = "public";
      doc.getElementById("le-status").value = "presented";
      click(m.w, m.root.querySelector('[data-retire="a5"]'));
      check("(6) Delete asks first and writes nothing yet", writes.length === 2 && /Delete this piece\?/.test(m.root.textContent));
      check("(6) the edit form keeps what was typed through that question", doc.getElementById("le-seen").value === "public");
      click(m.w, m.root.querySelector("[data-retireno]"));
      m.root.querySelector('[data-editform="a5"]').dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
      return settle();
    }).then(function () {
      const w2 = writes[2] || { body: {}, init: {} };
      check("(6) Save PATCHes status and audience with who changed it",
        w2.init.method === "PATCH" && w2.body.seen_by === "public" && w2.body.status === "presented" && w2.body.updated_by === "Ashley", JSON.stringify(w2.body));
      openEdit(m, "a5");
      click(m.w, m.root.querySelector('[data-retire="a5"]'));
      click(m.w, m.root.querySelector('[data-retireyes="a5"]'));
      return settle();
    }).then(function () {
      const w3 = writes[3] || { body: {}, init: {} };
      check("(6) Retire sets retired_at; nothing is deleted", w3.init.method === "PATCH" && !!w3.body.retired_at);
      check("(6) no write ever uses DELETE", writes.every(function (x) { return x.init.method !== "DELETE"; }));
    });
  });
});

// ── (7) Links, not bytes; tokens; words ──────────────────────────────────
block("(7)", function () {
  const M = loadModule({}).M;
  check("(7) a Drive link reads as drive", M._homeForUrl("https://drive.google.com/file/d/x/view") === "drive");
  // Sam, 2026-10-08 (Open Asks Sheet 49): the team's files live on its SharePoint site,
  // stored under the same `drive` home value (cpl_library_home_ck has no other).
  check("(7) a SharePoint link files under the team home", M._homeForUrl("https://studentrcc.sharepoint.com/:p:/r/sites/MilitaryArticulationPlatform/Shared%20Documents/CCCCO/AI/CPLLibrary/deck.pptx") === "drive");
  check("(7) a team-home record names where its link goes",
    M._homeOf({ home: "drive", url: "https://studentrcc.sharepoint.com/:b:/r/sites/x/a.pdf" }).label === "Team SharePoint" &&
    M._homeOf({ home: "drive", url: "https://drive.google.com/file/d/x/view" }).label === "Google Drive");
  check("(7) the tab links the SharePoint CPLLibrary folder and no Drive folder",
    /studentrcc\.sharepoint\.com\/:f:\/r\/sites\/MilitaryArticulationPlatform\/Shared%20Documents\/CCCCO\/AI\/CPLLibrary"/.test(SRC) &&
    !/drive\.google\.com\/drive\/folders/.test(SRC));
  check("(7) a tracker link reads as the public repo", M._homeForUrl("https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/a.pptx") === "public_repo");
  check("(7) a vault link reads as the vault", M._homeForUrl("https://github.com/samueltlee/CPLBrain/blob/main/a.pptx") === "vault");
  check("(7) the tab never touches Storage", !/storage\/v1/.test(SRC));
  check("(7) the tab never deletes", !/method\s*:\s*["']DELETE/i.test(SRC) && !/"DELETE"/.test(SRC));
  const css = (SRC.match(/function ensureCss\(\)[\s\S]*?\n  }\n/) || [""])[0];
  check("(7) the injected CSS uses tokens, never a raw hex", css.length > 2000 && !/#[0-9a-fA-F]{3,8}\b(?![-\w])/.test(css.replace(/"#" \+ ROOT_ID/g, "")));
  check("(7) plain words, no emoji or marks", !/[\u{1F300}-\u{1FAFF}✅✔✓❌⚠🔒]/u.test(SRC));
  check("(7) American spelling in rendered text", !/\b(colour|behaviour|organisation|catalogue|centre|licence)\b/i.test(SRC));
});

// ── (8) A private window still renders ───────────────────────────────────
block("(8)", function () {
  const m = loadModule({ noStorage: true });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    check("(8) with storage blocked the tab renders its locked state", /team phrase/.test(m.root.textContent) && m.calls.length === 0, m.root.textContent);
  });
});

// ── (9) Start a piece: a brief saves a Requested record, In development tracks it ──
// Sam, 2026-10-05, on mockup version 2: "Mockup looks great. Let's go with it."
const DEV_ROWS = ROWS.concat([
  { id: "b1", slug: "summit-table-sheet-x1", title: "Noncredit CPL by college, for the summit table", kind: "spreadsheet",
    occasion: "Vision 2030 Noncredit Summit", status: "requested", seen_by: "colleges", home: "not_filed", url: null,
    added_by: "Sam", created_at: "2026-10-06T01:00:00Z", versions: [],
    brief: { say: "Each college's noncredit CPL awards", due: "The week of the summit", requested_by: "Sam", requested_on: "2026-10-06" } },
  { id: "b2", slug: "funding-deck-x2", title: "What colleges can expect from the funding", kind: "deck",
    status: "draft", seen_by: "team", home: "drive", url: "https://drive.google.com/file/d/draft/view",
    added_by: "Ashley", created_at: "2026-10-05T01:00:00Z",
    versions: [{ label: "v1", date: "2026-10-05", filed_at: "2026-10-05T18:42:10Z", size: "200 KB", status: "Draft", url: "https://drive.google.com/file/d/draft/view" }],
    brief: { say: "Three points", requested_by: "Ashley", requested_on: "2026-10-05" } }
]);
block("(9)", function () {
  const writes = [];
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method) { writes.push({ url: url, init: init, body: JSON.parse(init.body) }); return response(201, [{ id: "new1" }]); }
    return response(200, DEV_ROWS);
  } });
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const t = m.root.textContent;
    const dev = m.root.querySelector(".lib-dev");
    check("(9) In development lists the briefs that are not yet approved", dev && dev.querySelectorAll(".lib-devitem").length === 2, dev && dev.textContent);
    check("(9) the register leaves them out", /7 pieces/.test(t) && !m.root.querySelector("#lib-register #lib-t-b1"), t.slice(0, 600));
    check("(9) a Requested piece is not counted as Not filed", /1\s*not filed/.test(t));
    const steps = function (id) { return m.root.querySelector("#lib-t-" + id).closest("article").querySelectorAll("ol.lib-steps li"); };
    const s1 = steps("b1"), s2 = steps("b2");
    check("(9) the four steps read Requested, Draft, Approved, Presented", Array.prototype.map.call(s1, function (l) { return l.textContent; }).join(",") === "Requested,Draft,Approved,Presented");
    check("(9) a Requested piece stands at step 1", s1[0].getAttribute("aria-current") === "step" && s1[0].className === "now");
    check("(9) a draft stands at step 2 with step 1 done", s2[0].className === "done" && s2[1].getAttribute("aria-current") === "step");
    const b2 = m.root.querySelector("#lib-t-b2").closest("article");
    check("(9) a filed draft opens from its card", !!b2.querySelector('a[href="https://drive.google.com/file/d/draft/view"]'));
    check("(9) the kind filter offers Spreadsheets", !!m.root.querySelector('[data-kind="spreadsheet"]'));
    click(m.w, m.root.querySelector('[data-brief="b1"]'));
    const ta = m.w.document.getElementById("lib-b-b1");
    const bt = ta ? ta.value : "";
    check("(9) Copy the brief shows the whole paste", !!ta && ta.hasAttribute("readonly"));
    check("(9) the brief names its record and what it must say", /record summit-table-sheet-x1/.test(bt) && /Kind: Spreadsheet/.test(bt) && /It must say: Each college's noncredit CPL awards/.test(bt) && /Seen by: The colleges it is made for/.test(bt), bt);
    check("(9) the brief hands the file over for the SharePoint folder and files it on this record",
      /Send me the file/.test(bt) && /SharePoint folder \(CPLLibrary\)/.test(bt) && /File it on record summit-table-sheet-x1/.test(bt) &&
      !/library_file\.py/.test(bt), bt);
    check("(9) the brief ends with what a good result looks like", /A good result: [^\n]+$/.test(bt), bt);
    check("(9) an unset source asks for live data first", /fetch live data first/.test(bt));
    m.M._state.rows.filter(function (r) { return r.id === "a2"; })[0].versions = [{ label: "v2", date: "2026-10-05", filed_at: "2026-10-05T18:42:10Z", size: "16 MB", status: "Draft" }];
    m.M.render();
    click(m.w, m.root.querySelector('[data-toggle="a2"]'));
    const vt = (m.w.document.getElementById("lib-d-a2") || {}).textContent || "";
    check("(9) a filed version shows the time it was filed (Sam's call 8)", /5 October 2026, 18:42 UTC/.test(vt), vt.slice(0, 400));
    const doc = m.w.document;
    // Start asks only for the title, the name and the instructions (Sam, 2026-12-15, the sidebar mock); its one fold
    // is a college's CPL Opportunity page, and every other choice is in the new piece's sidebar.
    check("(9) ⭐ the panel holds a new piece's title and name, no More about it, and no second form",
      !!doc.getElementById("ls-title") && doc.getElementById("ls-by").value === "Sam" && /CPL Opportunity page/.test((doc.querySelector("#ls-more > summary") || {}).textContent || "") &&
      !doc.getElementById("ls-due") && !doc.getElementById("ls-seen") && !doc.getElementById("ls-project") && !doc.getElementById("lib-startform"));
    check("(9) Start asks nothing about the quiz, the words or the Public Library", !doc.getElementById("lsf-quiz") && !doc.getElementById("lsf-asis") &&
      !doc.querySelector("#ls-more ~ #lsp-q, .lib-panel > #lsp-q"));
    doc.getElementById("ls-title").value = "Summit table";
    go(m);
    check("(9) Start with no instructions writes nothing", writes.length === 0 && /say in Instructions what to make/.test(m.root.textContent));
    check("(9) the typed title survives that repaint", doc.getElementById("ls-title").value === "Summit table");
    openStart(m, "A spreadsheet of awards by college");
    go(m);
    return settle();
  }).then(function () {
    const w0 = writes[0] || { body: {}, init: { headers: {} } };
    const b = w0.body.brief || {};
    check("(9) ⭐ Start POSTs one Requested record, with no second step", w0.init.method === "POST" && /\/rest\/v1\/cpl_library$/.test(w0.url) && w0.body.status === "requested", JSON.stringify(w0.body));
    check("(9) it has no file yet", w0.body.home === "not_filed" && w0.body.url === null);
    check("(9) the brief keeps what it must say and who asked", b.say === "A spreadsheet of awards by college" && b.requested_by === "Sam" && /^\d{4}-\d{2}-\d{2}$/.test(b.requested_on || ""), JSON.stringify(b));
    check("(9) the kind reads from the instructions (a spreadsheet)", w0.body.kind === "spreadsheet", w0.body.kind);
    check("(9) ⭐ Start saves no quiz, words-as-written or public answer: the sidebar asks them",
      !("quiz" in b) && !("as_written" in b) && !("public_allowed" in w0.body), JSON.stringify(w0.body));
    check("(9) For defaults to the team", w0.body.seen_by === "team");
    check("(9) the write carries the team phrase", w0.init.headers["x-team-pass"] === "p");
    check("(9) the saved brief opens for copying", m.M._state.briefShown.new1 === true);
    check("(9) the panel empties for the next piece", m.w.document.getElementById("ls-title").value === "" && m.w.document.getElementById("lc-instr").value === "");
  });
});

// ── (9b) File it on a brief moves it to Draft; a dateless record takes the day (Sam, 2026-10-27) ──
// Sam filed the Workplan Update through Edit record, the only control the In development card
// offered, set it to Approved, and it dropped to the bottom of the register with no date.
block("(9b)", function () {
  const writes = [];
  const rows = ROWS.concat([
    { id: "r1", slug: "workplan-update-x", title: "CPL Initiative Workplan Update", kind: "document", status: "requested",
      seen_by: "team", home: "not_filed", url: null, made_on: null, created_at: "2026-10-26T23:14:06Z",
      brief: { say: "Update the attached document.", due: "Today", requested_by: "Sam", requested_on: "2026-10-26" }, versions: [] },
    { id: "r2", slug: "approved-no-date", title: "Approved, no date", kind: "document", status: "requested",
      seen_by: "team", home: "not_filed", url: null, made_on: null, brief: { say: "x" }, versions: [] }
  ]);
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method) { writes.push({ url: url, init: init, body: JSON.parse(init.body) }); return response(201, [{}]); }
    return response(200, rows);
  } });
  const day = /^\d{4}-\d{2}-\d{2}$/;
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const doc = m.w.document;
    const card = doc.getElementById("lib-t-r1").closest("article");
    const btn = card.querySelector('[data-file="r1"]');
    check("(9b) a Requested card in In development offers File it", !!btn && card.closest(".lib-dev") !== null);
    click(m.w, btn);
    check("(9b) the File it form names the piece it files", /File CPL Initiative Workplan Update/.test(doc.getElementById("lib-addform").textContent));
    doc.getElementById("la-url").value = "https://studentrcc.sharepoint.com/sites/x/Drafts/20261026_Workplan.docx";
    submit(m, "#lib-addform");
    return settle();
  }).then(function () {
    const w0 = writes[0] || { body: {}, init: {} };
    check("(9b) ⭐ File it on a Requested piece moves it to Draft, as the brief's paste says",
      w0.init.method === "PATCH" && /id=eq\.r1$/.test(w0.url) && w0.body.status === "draft" && w0.body.home === "drive", JSON.stringify(w0.body));
    check("(9b) a record filed without a date takes the day it is filed", day.test(w0.body.made_on || ""), w0.body.made_on);
    check("(9b) and says where it went", /now a Draft, under In development/.test(m.root.textContent));
    openEdit(m, "r2");
    m.w.document.getElementById("le-status").value = "approved";
    submit(m, 'form[data-editform="r2"]');
    return settle();
  }).then(function () {
    const e = writes.filter(function (x) { return /id=eq\.r2$/.test(x.url); })[0] || { body: {} };
    check("(9b) Edit moving a dateless brief past Requested gives it today's date", e.body.status === "approved" && day.test(e.body.made_on || ""), JSON.stringify(e.body));
    openEdit(m, "r2");
    m.w.document.getElementById("le-status").value = "requested";
    submit(m, 'form[data-editform="r2"]');
    return settle();
  }).then(function () {
    const e = writes.filter(function (x) { return /id=eq\.r2$/.test(x.url); })[1] || { body: {} };
    check("(9b) a brief kept at Requested stays undated (it is not made yet)", e.body.status === "requested" && !("made_on" in e.body), JSON.stringify(e.body));
    m.M._state.form = null; m.M._state.formFor = null; m.M.render();
    click(m.w, m.root.querySelector('[data-file="a1"]'));
    m.w.document.getElementById("la-url").value = "https://drive.google.com/file/d/deck/view";
    submit(m, "#lib-addform");
    return settle();
  }).then(function () {
    const e = writes.filter(function (x) { return /id=eq\.a1$/.test(x.url); })[0] || { body: {} };
    check("(9b) File it on a dated Draft changes only the link", !("status" in e.body) && !("made_on" in e.body) && e.body.url === "https://drive.google.com/file/d/deck/view", JSON.stringify(e.body));
  });
});

// ── (10) The schema takes the new kind, the new status and the brief ─────
block("(10)", function () {
  check("(10) kind accepts spreadsheet and visual", /add constraint cpl_library_kind_ck\s+check \(kind in \('deck', 'film', 'document', 'spreadsheet', 'visual'\)\)/.test(SQL));
  check("(10) status accepts requested", /add constraint cpl_library_status_ck\s+check \(status is null or status in \('requested', 'draft', 'approved', 'presented'\)\)/.test(SQL));
  check("(10) the brief is one bounded jsonb object", /add column if not exists brief jsonb/.test(SQL) && /jsonb_typeof\(brief\) = 'object'/.test(SQL));
  const M = loadModule({}).M;
  check("(10) a Requested record is in development, an approved one is not",
    M._isDev({ status: "requested" }) && M._isDev({ status: "draft", brief: {} }) && !M._isDev({ status: "approved", brief: {} }) && !M._isDev({ status: "draft" }));
});

// ── (11) Made for an entity (Sam, Open Asks Sheet 120, 2026-10-23) ───────
// Sam: "sort on the libraries for the type (college, agency, vendor, CO) and add the
// name of the entity we are making this for and have it filterable by whatever
// entities we've created something for"; his rulings: five types with a typed Other,
// a college's record pair in one step from the tab, and Kind gains visual.
const FOR_ROWS = [
  Object.assign({}, ROWS[2], { id: "f1", slug: "cpl-opportunity-bakersfield-visual", title: "Bakersfield College: CPL Opportunity Analysis", kind: "visual",
    occasion: "CPL college workgroup meeting", made_on: "2026-10-21", status: "draft", seen_by: "public", home: "web",
    url: "https://cpl-initiative.github.io/cpl-project-tracker/cpl-opportunity/?college=Bakersfield%20College", for_kind: "college", for_name: "Bakersfield College", versions: [] }),
  Object.assign({}, ROWS[3], { id: "f2", slug: "dsp-credit-starting-points", title: "DSP Credit Starting Points", kind: "visual", for_kind: "agency", for_name: "DDS, Aging and LWDA" }),
  Object.assign({}, ROWS[4], { id: "f3", slug: "ironworker-union-brief", title: "Ironworker union brief", kind: "document", for_kind: "other", for_category: "Union", for_name: "Ironworkers Local 433" }),
  ROWS[4]
];
const MAP_NAMES = [
  { college_name: "Bakersfield College", entity_kind: "college", district: "Kern Community College District" },
  { college_name: "Norco College", entity_kind: "college", district: "Riverside Community College District" },
  { college_name: "Riverside City College", entity_kind: "college", district: "Riverside Community College District" }
];
function loadFor(author) {
  const writes = [];
  const m = loadModule({ phrase: "p", author: author, fetch: function (url, init) {
    if (init && init.method) { writes.push({ url: url, init: init, body: JSON.parse(init.body) }); return response(201, [{ id: "new" }]); }
    if (/map_colleges/.test(url)) return response(200, MAP_NAMES);
    return response(200, FOR_ROWS);
  } });
  m.writes = writes;
  return m;
}
function submit(m, sel) { m.root.querySelector(sel).dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true })); }
function change(m, id, value) { const n = m.w.document.getElementById(id); n.value = value; n.dispatchEvent(new m.w.Event("change", { bubbles: true })); }
block("(11)", function () {
  const m = loadFor("Ashley"), doc = m.w.document;
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    check("(11) the Kind filter offers Visuals", !!m.root.querySelector('[data-kind="visual"]'));
    check("(11) a record says who it is made for, type and name", /Made for A specific college · For Bakersfield College/.test(doc.getElementById("lib-t-f1").closest("article").textContent));
    check("(11) an Other record shows its typed category", /Made for Union · For Ironworkers Local 433/.test(doc.getElementById("lib-t-f3").closest("article").textContent));
    check("(11) a record made for no one entity says nothing of it", !/Made for/.test(doc.getElementById("lib-t-a5").closest("article").textContent));
    const forBtns = Array.prototype.map.call(m.root.querySelectorAll("[data-madefor]"), function (b) { return b.getAttribute("data-madefor"); });
    check("(11) Made for offers the six types (Student/Community since S789, All colleges since S810), and Other because an Other piece exists", forBtns.join(",") === "all,colleges,college,district,agency,vendor,co,community,other", forBtns.join(","));
    click(m.w, m.root.querySelector('[data-madefor="agency"]'));
    check("(11) Agencies shows the agency piece alone", m.root.querySelectorAll(".lib-item").length === 1 && /Showing 1 of 4/.test(m.root.textContent));
    click(m.w, m.root.querySelector('[data-madefor="all"]'));
    const names = Array.prototype.map.call(doc.getElementById("lib-for").options, function (o) { return o.value; });
    check("(11) For lists the names present, sorted, after Anyone", names.join("|") === "all|Bakersfield College|DDS, Aging and LWDA|Ironworkers Local 433", names.join("|"));
    change(m, "lib-for", "Bakersfield College");
    check("(11) picking a name shows that entity's pieces", m.root.querySelectorAll(".lib-item").length === 1);
    change(m, "lib-for", "all");
    const q = doc.getElementById("lib-q"); q.value = "ironworkers local"; q.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("(11) search finds a piece by the entity's name", m.root.querySelectorAll(".lib-item").length === 1);
    q.value = ""; q.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    openStart(m, "A visual for the college's CSM meeting");
    change(m, "ls-forkind", "college");
    return settle();
  }).then(function () {
    check("(11) a brief made for a college reads MAP's college list, with the phrase, once it opens",
      m.calls.some(function (c) { return /map_colleges\?select=college_name/.test(c.url) && c.init.headers["x-team-pass"] === "p"; }));
    check("(11) and offers the names as a datalist on the For field, More about it staying open",
      !!doc.querySelector('#lib-names-colleges option[value="Riverside City College"]') && doc.getElementById("ls-forname").getAttribute("list") === "lib-names-colleges" && doc.getElementById("ls-more").open);
    doc.getElementById("ls-forname").value = "riverside city college";
    doc.getElementById("ls-occasion").value = "CSM meeting, 2026-10-28";
    go(m);
    return settle();
  }).then(settle).then(function () {
    const w = m.writes;
    check("(11) Make writes the pair: two POSTs to cpl_library", w.length === 2 && w.every(function (x) { return x.init.method === "POST" && /cpl_library$/.test(x.url); }), String(w.length));
    const v = w[0] ? w[0].body : {}, wb = w[1] ? w[1].body : {};
    check("(11) the page record: kind visual, the college as MAP spells it, the live page's link, under the library (Sheet 131 card 2)",
      v.kind === "visual" && v.for_kind === "college" && v.for_name === "Riverside City College" && v.home === "web" &&
      v.url === "https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-opportunity/?college=Riverside%20City%20College", JSON.stringify(v));
    check("(11) its slug follows the first twelve", v.slug === "cpl-opportunity-riverside-city-visual" && wb.slug === "cpl-opportunity-riverside-city-workbook", v.slug + " " + wb.slug);
    check("(11) the workbook record: a spreadsheet, not filed yet, made for the same college",
      wb.kind === "spreadsheet" && wb.home === "not_filed" && wb.url === null && wb.for_name === "Riverside City College" && /Download CPL Extract/.test(wb.rebuild_from), JSON.stringify(wb));
    check("(11) both say who made them and carry the occasion", v.added_by === "Ashley" && wb.added_by === "Ashley" && v.occasion === "CSM meeting, 2026-10-28" && /Ashley/.test(v.made_by));
    check("(11) and the tab says so in words", /Riverside City College's CPL Opportunity page and its workbook are in the Library/.test(m.root.textContent), m.root.textContent.slice(0, 400));
  });
});
block("(11b)", function () {
  const m = loadFor("Ashley"), doc = m.w.document;
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    openStart(m, "A visual");
    change(m, "ls-forkind", "college");
    return settle();
  }).then(function () {
    doc.getElementById("ls-forname").value = "Bakersfield College";
    go(m);
    return settle();
  }).then(function () {
    check("(11b) a college whose pair exists is asked about, not refused, and nothing is written",
      m.writes.length === 0 && !!doc.getElementById("lib-dup") && /Bakersfield College: CPL Opportunity Analysis is already in the Library/.test(m.root.textContent));
    doc.getElementById("ls-forname").value = "Nowhere College";
    go(m);
    return settle();
  }).then(function () {
    check("(11b) a name MAP does not list is refused", m.writes.length === 0 && /Pick the college from MAP's list/.test(m.root.textContent));
    change(m, "ls-forkind", "agency");
    doc.getElementById("ls-forname").value = "EDD ELL IET Fund grantees";
    doc.getElementById("ls-occasion").value = "Grantees meeting";
    doc.getElementById("ls-title").value = "ELL IET grantees";
    return settle();
  }).then(function () {
    check("(11b) for an agency the panel keeps the entity set, nothing written yet",
      m.writes.length === 0 && doc.getElementById("ls-forkind").value === "agency" &&
      doc.getElementById("ls-forname").value === "EDD ELL IET Fund grantees" && doc.getElementById("ls-occasion").value === "Grantees meeting");
    doc.getElementById("lc-instr").value = "What the grantees' training could earn as credit";
    go(m);
    return settle();
  }).then(function () {
    const b = m.writes[0] ? m.writes[0].body : {};
    check("(11b) the brief saves Requested, kind visual, with the entity", b.status === "requested" && b.kind === "visual" && b.for_kind === "agency" && b.for_name === "EDD ELL IET Fund grantees" && b.for_category === null, JSON.stringify(b));
    const text = m.M._briefText({ slug: "ell-iet-grantees", title: "ELL IET grantees", kind: "visual", for_kind: "agency", for_name: "EDD ELL IET Fund grantees", brief: { say: "x" } });
    check("(11b) the paste names who it is made for and the agency template", /Made for: Made for Agency · For EDD ELL IET Fund grantees/.test(text) && /agency template/.test(text) && /20261020_DSP_Credit_Starting_Points\.html/.test(text), text);
    check("(11b) a college's paste names no agency template", !/agency template/.test(m.M._briefText({ slug: "s", title: "t", kind: "visual", for_kind: "college", for_name: "Norco College", brief: {} })));
  });
});
// ── (11e) A duplicate is a warning with three ways on (COBIx relaying Sam, 2026-11-18) ───
// Ashley's "Foothill College Sheet Metal CPL Opportunities" was refused because Foothill's pair existed. The same
// college is not a duplicate; a matching working title and occasion is, and even then the person chooses.
block("(11e)", function () {
  const m = loadFor("Ashley"), doc = m.w.document;
  const fill = function (title, occasion, instr) {
    openStart(m, instr || "The sheet metal apprenticeship and the credit it could earn");
    change(m, "ls-forkind", "college");
    return settle().then(function () {
      doc.getElementById("ls-forname").value = "Bakersfield College";
      doc.getElementById("ls-title").value = title;
      doc.getElementById("ls-occasion").value = occasion;
      go(m);
      return settle();
    });
  };
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    return fill("Bakersfield College Sheet Metal CPL Opportunities", "Apprenticeship Sprint");
  }).then(function () {
    const w = m.writes, b = w[0] ? w[0].body : {};
    check("(11e) a college visual with its own title is one new piece, though the college's pair exists", w.length === 1 && !doc.getElementById("lib-dup"), String(w.length));
    check("(11e) it is Requested, under its own slug, never the pair's",
      b.status === "requested" && /^bakersfield-college-sheet-metal-cpl-opportunities-/.test(b.slug) && !/^cpl-opportunity-/.test(b.slug) && b.for_name === "Bakersfield College" && b.occasion === "Apprenticeship Sprint", JSON.stringify(b));
    m.writes.length = 0;
    return fill("Bakersfield College: CPL Opportunity Analysis", "CPL college workgroup meeting");
  }).then(function () {
    check("(11e) a matching title and occasion asks, writing nothing", m.writes.length === 0 && !!doc.getElementById("lib-dup"));
    check("(11e) with three choices: open it, add a new version, start a separate piece",
      !!doc.querySelector('[data-dupopen="f1"]') && !!doc.querySelector('[data-dupver="f1"]') && !!doc.querySelector("[data-dupgo]"));
    click(m.w, doc.querySelector("[data-dupgo]"));
    return settle();
  }).then(settle).then(function () {
    const b = m.writes[0] ? m.writes[0].body : {};
    check("(11e) Start a separate piece anyway writes one piece under its own slug, leaving the pair alone",
      m.writes.length === 1 && b.status === "requested" && b.slug !== "cpl-opportunity-bakersfield-visual" && !/^cpl-opportunity-/.test(b.slug), JSON.stringify(b));
    m.writes.length = 0;
    return fill("Update to the Board of Governors", "Board of Governors, July 2026", "Slides for the board");
  }).then(function () {
    check("(11e) any new piece matching a title and occasion asks too", m.writes.length === 0 && !!doc.getElementById("lib-dup"));
    const ver = doc.querySelector("[data-dupver]");
    click(m.w, ver);
    check("(11e) Add this as a new version opens the new-version filing for that piece", !!doc.getElementById("la-url") && !doc.getElementById("lib-dup") && m.writes.length === 0);
    click(m.w, doc.querySelector("[data-unpiece]"));
    return fill("Update to the Board of Governors", "A different occasion", "Slides for the board");
  }).then(function () {
    check("(11e) the same title for a different occasion is not a duplicate", m.writes.length === 1 && !doc.getElementById("lib-dup"), String(m.writes.length));
  });
});
block("(11c)", function () {
  const m = loadFor("Sam"), doc = m.w.document;
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    openEdit(m, "a5");
    check("(11c) Edit offers Made for, unset for an older record, and no name field yet", doc.getElementById("le-forkind").value === "" && !doc.getElementById("le-forname"));
    change(m, "le-forkind", "other");
    check("(11c) choosing Other asks for the category and the name", !!doc.getElementById("le-forcat") && !!doc.getElementById("le-forname"));
    doc.getElementById("le-forname").value = "Ironworkers Local 433";
    submit(m, '[data-editform="a5"]');
    check("(11c) Other without a category is refused in words, and nothing is written", m.writes.length === 0 && /Type the category for Other/.test(m.root.textContent));
    check("(11c) the typed name survives that repaint", doc.getElementById("le-forname").value === "Ironworkers Local 433");
    doc.getElementById("le-forcat").value = "Union";
    submit(m, '[data-editform="a5"]');
    return settle();
  }).then(function () {
    const b = m.writes[0] ? m.writes[0].body : {};
    check("(11c) Save PATCHes the type, the category and the name", m.writes[0] && m.writes[0].init.method === "PATCH" && b.for_kind === "other" && b.for_category === "Union" && b.for_name === "Ironworkers Local 433", JSON.stringify(b));
    openAdd(m);
    check("(11c) Add offers Visual first among the kinds", doc.getElementById("la-kind").options[0].value === "visual");
    doc.getElementById("la-url").value = "https://claude.ai/artifact/abc";
    doc.getElementById("la-title").value = "Ventura visual";
    change(m, "la-forkind", "college");
    return settle();
  }).then(function () {
    check("(11c) a college picked in Add offers MAP's names", doc.getElementById("la-forname").getAttribute("list") === "lib-names-colleges");
    doc.getElementById("la-forname").value = "bakersfield college";
    submit(m, "#lib-addform");
    return settle();
  }).then(function () {
    const b = m.writes[1] ? m.writes[1].body : {};
    check("(11c) Add writes kind visual with the college as MAP spells it", b.kind === "visual" && b.for_kind === "college" && b.for_name === "Bakersfield College" && b.for_category === null, JSON.stringify(b));
  });
});
block("(11d)", function () {
  check("(11d) the schema holds the three made-for columns under one check", /add column if not exists for_kind/.test(SQL) && /add column if not exists for_category/.test(SQL) && /add column if not exists for_name/.test(SQL) && /cpl_library_for_ck/.test(SQL));
  check("(11d) Other needs its category, a name needs a type, and the six types are named",
    /\(for_kind is not distinct from 'other'\) = \(for_category is not null\)/.test(SQL) && /for_name is null or for_kind is not null/.test(SQL) &&
    /for_kind in \('colleges', 'college', 'district', 'agency', 'vendor', 'co', 'community', 'other'\)/.test(SQL));
  const M = loadModule({}).M;
  check("(11d) the pair's slug follows the first twelve", M._collegeSlug("Mt San Antonio College") === "mt-san-antonio" && M._collegeSlug("San Bernardino Valley College") === "san-bernardino-valley" && M._collegeSlug("College of Alameda") === "college-of-alameda");
  check("(11d) who a piece is made for reads in words", M._forLine({ for_kind: "co" }) === "Made for Chancellor's Office" && M._forLine({ for_kind: "other", for_category: "Union", for_name: "Local 433" }) === "Made for Union · For Local 433" && M._forLine({}) === "");
});

// ── (13) Changes to make (Sam, 2026-10-25) ───────────────────────────────
// "I'd like to request some edits from the Library edit form but there's no place
// for me to enter my comments and then Refresh based on the input."
block("(13)", function () {
  const writes = [];
  const rows = JSON.parse(JSON.stringify(ROWS));
  rows[0].rebuild_from = "CPLBrain/04-projects/noncredit-summit/build.py";
  rows[0].updated_by = "Sam"; rows[0].updated_at = "2026-10-25T23:10:00Z";
  rows[0].url = "https://studentrcc.sharepoint.com/x/slides.pptx"; rows[0].home = "drive";
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method) { writes.push({ url: url, init: init, body: JSON.parse(init.body) }); return response(204, ""); }
    return response(200, rows);
  } });
  const doc = m.w.document;
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const card = function (id) { return m.root.querySelector("#lib-t-" + id).closest("article"); };
    check("(13) a piece with changes to make offers Copy the request; one without does not",
      !!card("a1").querySelector('[data-request="a1"]') && !card("a5").querySelector("[data-request]"));
    check("(13) its flag reads the changes in words", /Changes to make: students served/.test(card("a1").textContent));
    click(m.w, card("a1").querySelector('[data-request="a1"]'));
    const ta = doc.getElementById("lib-r-a1"), t = ta ? ta.value : "";
    check("(13) Copy the request shows the whole paste, read-only, labeled", !!ta && ta.hasAttribute("readonly") &&
      !!doc.querySelector('label[for="lib-r-a1"]'));
    check("(13) ⭐ the paste names the record, its link, its source and the changes, with who asked",
      /record noncredit-summit-cpl-slides/.test(t) && /Its link: https:\/\/studentrcc/.test(t) &&
      /Its source: CPLBrain\/04-projects\/noncredit-summit\/build\.py/.test(t) &&
      /Changes to make \(Sam, 25 October 2026\):\nstudents served, the week of the summit/.test(t), t);
    check("(13) it keeps the link, and empties the box and clears the request when done",
      /keep its link/.test(t) && /empty Changes to make and clear regen/.test(t) && /committed receipt/.test(t));
    check("(13) it ends with what a good result looks like", /A good result: [^\n]+$/.test(t));
    openEdit(m, "a5");
    check("(13) Edit the record opens inside the card's Details, with no comment box of its own (Version 22)",
      !doc.getElementById("le-refresh") && !!card("a5").querySelector('.lib-details [data-editform="a5"]'));
  });
});

// ── (14) Regenerate (Sam, 2026-10-26) ────────────────────────────────────
// "I want to make sure I can Regenerate a visual when I either add a document or note
// to it ... Also, when I want to generate a new visual based on a document I upload."
block("(14)", function () {
  const writes = [];
  const rows = JSON.parse(JSON.stringify(ROWS));
  rows[2].public_listed = true; rows[2].refresh_note = "Name the noncredit lead"; rows[2].version = "2";
  rows[2].sources = [{ title: "Sheet 129 notes", url: null, text: "Lead with the outcomes.", added_by: "Sam", added_on: "2026-10-26" }];
  rows[2].regen = { requested_at: "2026-10-26T14:05:00Z", requested_by: "Sam", publish: "show",
    ready_at: "2026-10-26T15:40:00Z", draft_url: "https://claude.ai/artifact/DRAFT1" };
  rows[3].regen = { requested_at: "2026-10-26T14:10:00Z", requested_by: "Ashley", publish: "show" };
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method) { writes.push({ url: url, init: init, body: JSON.parse(init.body) }); return response(204, ""); }
    return response(200, rows);
  } });
  const doc = m.w.document, M = m.M;
  const drop = function (file) {
    const ev = new m.w.Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "dataTransfer", { value: { files: [file] } });
    doc.getElementById("lib-drop").dispatchEvent(ev);
  };
  check("(14) a request's state reads from the record",
    M._regenState({}) === null && M._regenState({ regen: { requested_at: "x" } }) === "waiting" &&
    M._regenState({ regen: { requested_at: "x", ready_at: "y" } }) === "ready" &&
    M._regenState({ regen: { requested_at: "x", ready_at: "y", publish: "replace" } }) === "approved" &&
    M._regenState({ regen: { requested_at: "x", ready_at: "y", approved_at: "z" } }) === "approved");
  check("(14) the schema adds both columns under checks, re-runnably",
    /add column if not exists sources jsonb not null default '\[\]'::jsonb/.test(SQL) && /add column if not exists regen\s+jsonb/.test(SQL) &&
    /cpl_library_sources_ck check \(\s*jsonb_typeof\(sources\) = 'array'/.test(SQL) && /cpl_library_regen_ck check \(\s*regen is null or/.test(SQL));
  return Promise.resolve(M.activate()).then(settle).then(function () {
    const card = function (id) { return m.root.querySelector("#lib-t-" + id).closest("article"); };
    check("(14) ⭐ every record offers its next step on the card: Revise, Ask for more changes or Change what you asked (Version 22)",
      ["a1", "a2", "a3", "a4", "a5"].every(function (id) {
        return !!card(id).querySelector('.lib-state [data-revise="' + id + '"], .lib-state [data-change="' + id + '"]'); }));
    check("(14) a waiting request names who asked and when, in words, and shows Other ways to make it open, with Copy for a session, when drafting here cannot work (issue 4456)",
      /Rebuild requested by Ashley, 26 October 2026, 14:10 UTC/.test(card("a4").querySelector(".lib-state").textContent) &&
      card("a4").querySelector('.lib-state [data-otherways="a4"]').getAttribute("aria-expanded") === "true" &&
      !!card("a4").querySelector('.lib-state .lib-other [data-request="a4"]') && !card("a4").querySelector('[data-draftnowform="a4"]') &&
      !card("a4").querySelector(".lib-flags"));
    check("(14) a ready draft leads with Open the draft and offers Replace the public copy and Ask for more changes",
      // One clear Open the draft button, never a link in a sentence (Sam, 2026-12-12, S801 item 7).
      card("a3").querySelector('a.lib-btn.lib-opendraft[href="https://claude.ai/artifact/DRAFT1"]') !== null &&
      card("a3").querySelectorAll(".lib-opendraft").length === 1 && !card("a3").querySelector('.lib-state p a[href="https://claude.ai/artifact/DRAFT1"]') &&
      !!card("a3").querySelector('[data-regenokform="a3"] button[type="submit"]') && /Ask for more changes/.test(card("a3").querySelector('[data-revise="a3"]').textContent));
    check("(14) a ready draft names its version, and the public one it would replace",
      /Version 3 is ready to review/.test(card("a3").querySelector(".lib-state").textContent) &&
      /Version 2 stays public until you replace it/.test(card("a3").querySelector(".lib-state").textContent),
      card("a3").querySelector(".lib-state").textContent);
    // A ready draft's card leads with Open the draft (Version 22); the paste for it still reads whole.
    const t = M._requestText(M._state.rows.filter(function (r) { return r.id === "a3"; })[0]);
    check("(14) the paste lists the documents and says how to read pasted text",
      /Documents to work from:\n- Sheet 129 notes: text pasted into the record, 23 characters \(added by Sam, 26 October 2026\)/.test(t) &&
      /select sources from cpl_library where slug = 'cpl-funding-in-motion';/.test(t), t);
    check("(14) the paste for a public piece holds the public copy until someone replaces it",
      /the public copy stays until someone presses Replace the public copy/.test(t), t);
    check("(14) ⭐ the paste asks for the draft remediated before it comes back",
      /Remediate the draft before you hand it over/.test(t) && /npm run a11y/.test(t) && /library_remediate\.js/.test(t), t);
    const pick = function (file) {
      const inp = doc.getElementById("cb-file-a5");
      Object.defineProperty(inp, "files", { value: [file], configurable: true });
      inp.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    };
    click(m.w, card("a5").querySelector('[data-revise="a5"]'));
    const box = card("a5").querySelector('form[data-cboxform="a5"]');
    check("(14) ⭐ Revise opens its box on the card it was pressed on, named for the piece (Version 22)",
      !!box && /Edit this page: Update to the Board of Governors/.test(box.textContent) && doc.activeElement === doc.getElementById("cb-instr-a5") && !doc.getElementById("lc-pu-revise"),
      box ? box.textContent.slice(0, 300) : m.root.textContent.slice(0, 300));
    check("(14) the box says a session makes a deck, and keeps a student's record out", /A Claude session makes the revision/.test(box.textContent) &&
      /Never add a student's record/.test(box.textContent) && /Save the request/.test(box.textContent) && box.querySelector('button[type="submit"].lib-btn.primary'));
    check("(14) a piece off the public library asks no publish question", !box.querySelector("select") && !/Replace the public copy/.test(box.textContent));
    doc.getElementById("cb-instr-a5").value = "Add the welding exhibit.";
    click(m.w, box.querySelector('[data-cbdocs="a5"]'));
    pick({ name: "Meeting notes.txt", text: function () { return Promise.resolve("The college asked about OSHA."); } });
    return settle();
  }).then(function () {
    const box = function () { return m.root.querySelector('form[data-cboxform="a5"]'); };
    check("(14) a file added in the box becomes a document to work from, read here, and the instructions survive the repaint",
      /Meeting notes/.test(box().querySelector(".lib-srcs").textContent) && doc.getElementById("cb-instr-a5").value === "Add the welding exhibit.");
    const inp = doc.getElementById("cb-file-a5");
    Object.defineProperty(inp, "files", { value: [{ name: "stray.txt", text: function () { return Promise.resolve("Not this one."); } }], configurable: true });
    inp.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    return settle();
  }).then(function () {
    click(m.w, m.root.querySelector('[data-srcdel="cb:1"]'));
    check("(14) Remove takes a document off the list", m.root.querySelectorAll('form[data-cboxform="a5"] .lib-srcs li').length === 1);
    doc.getElementById("cb-link-a5").value = "https://example.org/guide.pdf";
    submit({ w: m.w, root: m.root }, 'form[data-cboxform="a5"]');
    return settle();
  }).then(function () {
    const w0 = writes[0] || { body: {}, init: {} };
    const b = w0.body || {};
    check("(14) ⭐ Revise and remediate writes the note, the documents and the request, with who asked",
      w0.init.method === "PATCH" && /id=eq\.a5$/.test(w0.url) && b.refresh_note === "Add the welding exhibit." && b.updated_by === "Sam" &&
      Array.isArray(b.sources) && b.sources.length === 2 &&
      b.sources[0].title === "Meeting notes" && b.sources[0].url === null && b.sources[0].text === "The college asked about OSHA." &&
      b.sources[1].title === "guide" && b.sources[1].url === "https://example.org/guide.pdf" && b.sources[1].text === null &&
      b.regen && b.regen.requested_by === "Sam" && b.regen.publish === "show" && /^\d{4}-\d{2}-\d{2}T/.test(b.regen.requested_at), JSON.stringify(b));
    check("(14) and says what happens next on the card itself, and closes the box",
      /Saved\. The next scheduled run makes this one/.test((m.root.querySelector("#lib-t-a5").closest("article").querySelector(".lib-msg") || {}).textContent || "") &&
      !m.root.querySelector('form[data-cboxform="a5"]'));
    const card = function (id) { return m.root.querySelector("#lib-t-" + id).closest("article"); };
    let scrolled = false;
    m.w.HTMLElement.prototype.scrollIntoView = function () { scrolled = true; };
    m.M._goToRequest("a4");
    check("(14) after a request saves, the page goes to its piece, Copy the request focused (S554)",
      doc.activeElement === card("a4").querySelector('[data-request="a4"]') && scrolled && /goToRequest\(id\)/.test(SRC));
    submit({ w: m.w, root: m.root }, '[data-regenokform="a3"]');
    return settle().then(function () {
      const w1 = writes[1] || { body: {}, init: {} };
      const g = (w1.body || {}).regen || {};
      check("(14) Replace the public copy keeps the request and adds who approved it, and when",
        w1.init.method === "PATCH" && /id=eq\.a3$/.test(w1.url) && g.draft_url === "https://claude.ai/artifact/DRAFT1" &&
        g.requested_by === "Sam" && g.approved_by === "Sam" && /^\d{4}-\d{2}-\d{2}T/.test(g.approved_at || ""), JSON.stringify(w1.body));
      check("(14) no Regenerate write deletes", writes.every(function (x) { return x.init.method !== "DELETE"; }));
      return card;
    });
  });
});

// ── (15) One card per project (Sam, 2026-10-28; mockup Version 20) ───────
// Pieces sharing `project` draw as one card with a row per piece, each title its link;
// a project of one keeps the plain card; Edit sets the project; Make a visual files the
// college's visual and workbook under one project.
const PROJ_ROWS = [
  { id: "p1", slug: "ell-iet-cpl-starting-points", title: "ELL IET CPL Starting Points", kind: "visual", project: "ELL IET CPL",
    occasion: "Prepare to meet with grant recipients on CPL", made_on: "2026-10-23", version: "2", status: "draft", seen_by: "public",
    home: "web", url: "https://cpl-initiative.github.io/cpl-project-tracker/library/ell-iet/", public_listed: true,
    for_kind: "agency", for_name: "EDD ELL IET Fund grantees", summary: "A card per ELL IET Fund project", versions: [] },
  { id: "p2", slug: "ell-iet-cpl-ideas", title: "ELL IET CPL Ideas", kind: "document", project: "ELL IET CPL",
    occasion: "Prepare to meet with grant recipients on CPL", made_on: "2026-10-22", status: "draft", seen_by: "public",
    home: "web", url: "https://claude.ai/artifact/x", public_listed: false, for_kind: "agency", for_name: "EDD ELL IET Fund grantees", versions: [] },
  { id: "p3", slug: "lone-deck", title: "A lone deck", kind: "deck", project: "Only me",
    occasion: "Prepare to meet with grant recipients on CPL", made_on: "2026-10-21", status: "draft", seen_by: "team",
    home: "not_filed", url: null, versions: [] }
];
block("(15)", function () {
  const writes = [];
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method && init.method !== "GET") { writes.push({ url: url, body: JSON.parse(init.body || "{}") }); return response(200, [{}]); }
    return response(200, PROJ_ROWS);
  } });
  const doc = m.w.document, M = m.M;
  return Promise.resolve(M.activate()).then(settle).then(function () {
    const cards = m.root.querySelectorAll("#lib-register article");
    check("(15) ⭐ every piece draws its own card, so the Cards count the List's rows (Sam's mock, 2026-12-02)", cards.length === 3, cards.length);
    check("(15) no project card is left", !m.root.querySelector("article.lib-proj"));
    const cardOf = function (id) { return doc.getElementById("lib-t-" + id).closest("article"); };
    // Group (Sam, 2026-12-12, S801 item 11), Grouped with until then.
    check("(15) each card says its Group, and None when nothing",
      /Group: ELL IET CPL/.test(cardOf("p1").textContent) && /Group: ELL IET CPL/.test(cardOf("p2").textContent) && /Group: Only me/.test(cardOf("p3").textContent));
    check("(15) the listed piece carries In the Public Library and offers Take off the Public Library; the other reads Team only",
      /In the Public Library/.test(doc.getElementById("lib-t-p1").textContent) && !!cardOf("p1").querySelector('[data-bartakeoff="p1"]') &&
      /Team only/.test(doc.getElementById("lib-t-p2").textContent) && !cardOf("p2").querySelector("[data-bartakeoff],[data-unpub]"));
    check("(15) the piece with no file keeps File it", !!cardOf("p3").querySelector("[data-file]"));
    click(m.w, cardOf("p2").querySelector("[data-toggle]"));
    check("(15) Details opens under its own card", !doc.getElementById("lib-d-p2").hidden && doc.getElementById("lib-d-p2").closest("article") === cardOf("p2"));
    openEdit(m, "p2");
    const pf = doc.getElementById("le-project");
    check("(15) Edit offers Group, filled, with the known groups to pick from", !!pf && pf.value === "ELL IET CPL" && /^Group$/.test((doc.querySelector('label[for="le-project"]') || {}).textContent || "") && /ELL IET CPL/.test((doc.getElementById("lib-projects") || {}).innerHTML || ""));
    pf.value = "";
    submit(m, 'form[data-editform="p2"]');
    return settle();
  }).then(function () {
    const e = writes.filter(function (x) { return /id=eq\.p2/.test(x.url); })[0];
    check("(15) clearing Project saves null", !!e && e.body.project === null, e && JSON.stringify(e.body));
    const pair = M._collegePair ? M._collegePair("Norco College", "x", "Sam") : null;
    check("(15) Make a visual files the visual and workbook under one project", !pair || (pair[0].project === "Norco College: CPL Opportunity Analysis" && pair[1].project === pair[0].project));
    check("(15) the schema adds project, re-runnable and capped", /add column if not exists project\s+text/.test(SQL) && /cpl_library_project_ck/.test(SQL));
  });
});

function remDeck() {
  const JSZip = require("../jszip.min.js"), z = new JSZip();
  const ns = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  z.file("docProps/core.xml", '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title></dc:title></cp:coreProperties>');
  z.file("ppt/slides/slide1.xml", '<p:sld ' + ns + '><p:cSld><p:spTree><p:sp><p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:bodyPr/><a:p><a:r><a:rPr/><a:t>Where the funding goes</a:t></a:r></a:p></p:txBody></p:sp>' +
    '<p:pic><p:nvPicPr><p:cNvPr id="4" name="Picture 3"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/></p:blipFill><p:spPr><a:xfrm><a:off x="600000" y="1500000"/><a:ext cx="5000000" cy="3000000"/></a:xfrm></p:spPr></p:pic>' +
    // A QR code (S517) with its label just below it.
    '<p:pic><p:nvPicPr><p:cNvPr id="6" name="Picture 5"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId3"/></p:blipFill><p:spPr><a:xfrm><a:off x="8000000" y="1500000"/><a:ext cx="2000000" cy="2000000"/></a:xfrm></p:spPr></p:pic>' +
    '<p:sp><p:nvSpPr><p:cNvPr id="7" name="TextBox 6"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="7800000" y="3600000"/><a:ext cx="2400000" cy="400000"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:p><a:r><a:rPr sz="2000"/><a:t>MAP Website</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>');
  z.file("ppt/slides/_rels/slide1.xml.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="image" Target="../media/image1.png"/><Relationship Id="rId3" Type="image" Target="../media/qr.png"/></Relationships>');
  z.file("ppt/media/image1.png", "png");
  z.file("ppt/media/qr.png", "qr png");
  return z.generateAsync({ type: "uint8array" }).then(function (u8) { return u8.buffer; });
}
// ── (16) Create or Remediate a Document (Sam, 2026-10-28; mockup Version 20) ──
// One place to add: the three buttons are gone; Start runs the path the choice names.
block("(16)", function () {
  const writes = [];
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (/functions\/v1\/alt-text-draft/.test(url)) {
      aiCalls.push({ headers: init.headers, body: JSON.parse(init.body) });
      return new Promise(function (r) { setTimeout(function () { r(response(200, { alt: "Screenshot of the MAP CPL Dashboard's CPL Opportunities view", decorative: false })); }, 40); });
    }
    if (init && init.method && init.method !== "GET") {
      writes.push({ url: url, method: init.method, body: JSON.parse(init.body || "{}") });
      return response(201, [init.method === "POST" && /cpl_library/.test(url) ? Object.assign({ id: "rem" + writes.length }, JSON.parse(init.body || "{}")) : {}]);
    }
    return response(200, ROWS);
  } });
  const aiCalls = [];
  const doc = m.w.document;
  const drop = function (file) {
    const ev = new m.w.Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "dataTransfer", { value: { files: [file] } });
    doc.getElementById("lib-drop").dispatchEvent(ev);
  };
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    check("(16) one panel, headed Create or Remediate a Document (Version 22: revising moved onto the card)", /^Create or Remediate a Document$/.test(doc.getElementById("lib-panel-h").textContent));
    check("(16) no Make a visual, Start a piece or Add to the Library button", !doc.getElementById("lib-make") && !doc.getElementById("lib-start") && !doc.getElementById("lib-add"));
    check("(16) one word starts it", doc.getElementById("lib-go").textContent.trim() === "Start");
    click(m.w, doc.getElementById("lib-go"));
    check("(16) Start with nothing says what to do, and opens no form", /Drop a file, paste a link, or say in Instructions what to make/.test(m.root.textContent) && !doc.getElementById("lib-startform") && !doc.getElementById("lib-addform"));
    const K = m.M._kindFromWords, S = m.M._defaultShape;
    check("(16) instructions that name a deck make a deck on the CO template with a script in the notes",
      K("A deck for the webinar on the funding") === "deck" && /Chancellor's Office template, with a speaker script in each slide's notes/.test(S("deck")));
    check("(16) a memo starts in the CO styles", K("A memo to the CIOs") === "document" && S("document") === "The Chancellor's Office styles");
    check("(16) ⭐ the kind the instructions name first wins (Sam's noncredit visual read as a Document, 2026-11-06)",
      K("Create a visual using the new format style ... documented with an exhibit ... see the brainstorming document linked") === "visual");
    openAdd(m, "https://studentrcc.sharepoint.com/sites/x/20261030_Summit_Funding.pptx");
    check("(16) a pasted link files as is by default, the link and a title from its name filled in",
      !!doc.getElementById("lib-addform") && doc.getElementById("la-url").value === "https://studentrcc.sharepoint.com/sites/x/20261030_Summit_Funding.pptx" &&
      doc.getElementById("la-title").value === "Summit Funding" && doc.getElementById("la-kind").value === "deck");
    doc.getElementById("lc-use-background").checked = true;
    doc.getElementById("lc-use-background").dispatchEvent(new m.w.Event("change", { bubbles: true }));
    doc.getElementById("lc-instr").value = "A one-page visual from this deck";
    doc.getElementById("ls-title").value = "Summit funding at a glance";
    click(m.w, doc.getElementById("lib-go"));
    return settle();
  }).then(function () {
    const nw = writes.filter(function (x) { return x.method === "POST" && /cpl_library$/.test(x.url); }).pop() || { body: {} };
    check("(16) ⭐ background saves at once, the link as a document to work from, no second form",
      !doc.getElementById("lib-startform") && nw.body.status === "requested" && nw.body.kind === "visual" && Array.isArray(nw.body.sources) && nw.body.sources.length === 1 &&
      nw.body.sources[0].url === "https://studentrcc.sharepoint.com/sites/x/20261030_Summit_Funding.pptx", JSON.stringify(nw.body).slice(0, 300));
    return remDeck();
  }).then(function (buf) {
    // The remediation module and its zip reader, as the page loads them on demand.
    m.w.JSZip = require("../jszip.min.js");
    m.w.CPL_REMEDIATE = require("../library_remediate.js");
    // The browser's image, canvas and QR reader, stood in for jsdom: the second picture
    // read (the QR code) holds a code; the first does not.
    m.w.URL.createObjectURL = function () { return "blob:pic"; };
    m.w.URL.revokeObjectURL = function () {};
    m.w.Image = function () { const self = this; Object.defineProperty(this, "src", { set: function () { self.naturalWidth = 3136; self.naturalHeight = 1000; setTimeout(function () { self.onload(); }, 0); } }); };
    m.w.HTMLCanvasElement.prototype.getContext = function () { return { drawImage: function () {}, fillRect: function () {}, getImageData: function (x, y, w, h) { return { data: new Uint8ClampedArray(4), width: w, height: h }; } }; };
    m.w.HTMLCanvasElement.prototype.toDataURL = function () { return "data:image/png;base64,QUJD"; };
    let qrReads = 0;
    m.w.jsQR = function () { qrReads++; return qrReads === 2 ? { data: "https://map.rccd.edu/" } : null; };
    drop({ name: "20261030_Webinar.pptx", arrayBuffer: function () { return Promise.resolve(buf); } });
    check("(16) a dropped deck is background, with no purpose to pick, and offers Keep the original file type", offersKeep(doc) && !/20261030_Webinar\.pptx: what is it for\?/.test(m.root.textContent));
    const auto = doc.getElementById("lc-autodraft");
    check("(16) the panel says what leaves the browser when drafting is on", /with drafting on, each picture and the words around it go to Claude for its alt text, and nothing else leaves until you file it/.test(m.root.textContent));
    check("(16) Claude drafting every picture is on by default, and says each picture goes to Claude (S517)", !!auto && auto.checked && /Each picture and the words around it go to Claude; turn this off for a file that shows a student's record/.test(auto.parentNode.textContent));
    keepKind(doc);
    click(m.w, doc.getElementById("lib-go"));
    const ready = function (n) { return doc.querySelector("[data-remgo]") || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return ready(n - 1); }); };
    const waiting = function (n) { return doc.querySelector("[data-remshow]") || doc.querySelector("[data-remgo]") || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 5); }).then(function () { return waiting(n - 1); }); };
    return waiting(400).then(function () {
      check("(16) the report waits while Claude drafts, and says so", !doc.querySelector("[data-remgo]") && /Reading the pictures|Claude is drafting alt text/.test(doc.querySelector(".lib-rem").textContent) && !!doc.querySelector("[data-remshow]"));
      return ready(300);
    });
  }).then(function () {
    const rem = doc.querySelector(".lib-rem");
    check("(16) Remediate reads the deck here and reports Fixed for you and, every draft already applied, Remediated for you (S553)", !!rem && /Fixed for you \(\d+\)/.test(rem.textContent) && /Remediated for you, to edit as needed \(2\)/.test(rem.textContent) &&
      !/Needs you/.test(rem.textContent) && !rem.querySelector("[data-remkeep]") && !rem.querySelector("[data-remkeepall]"), rem && rem.textContent.slice(0, 300));
    const rec = writes.filter(function (w) { return w.method === "POST" && /cpl_library/.test(w.url) && w.body.status !== "requested"; });
    check("(16) the file is in the Library as soon as it opens: one Draft record, no link yet, named for the file", rec.length === 1 && rec[0].body.status === "draft" && rec[0].body.home === "not_filed" &&
      rec[0].body.url === null && rec[0].body.file_name === "20261030_Webinar.pptx" && rec[0].body.title === "Webinar" && rec[0].body.kind === "deck" && rec[0].body.remediation === "in_remediation", JSON.stringify(rec));
    check("(16) the title it set is listed", /Document title set: Where the funding goes/.test(rem.textContent));
    check("(16) a deck's contrast is checked here, so the page no longer sends it to the Accessibility Checker", !/contrast is not checked here/i.test(rem.textContent));
    const fields = doc.querySelectorAll("[data-remtext]"), alt0 = fields[0], qrField = fields[1];
    check("(16) the report opens with Claude's draft in place, and says Claude drafted it", alt0.value === "Screenshot of the MAP CPL Dashboard's CPL Opportunities view" && /Drafted by Claude from the picture and its slide/.test(rem.textContent), alt0.value);
    const c = aiCalls[0] || { headers: {}, body: {} };
    check("(16) the picture goes to alt-text-draft shrunk to 1568 pixels, with the team phrase and the slide's words", c.body.image === "QUJD" && c.body.media_type === "image/png" && c.headers["x-team-pass"] === "p" &&
      /^The slide's title: Where the funding goes\nOther words on the slide, top to bottom: MAP Website$/.test(c.body.context), JSON.stringify(c.body).slice(0, 300));
    check("(16) a QR code the page read keeps its own draft, the address and the label below it, and is not sent to Claude", aiCalls.length === 1 && qrField.value === "QR code to MAP Website, map.rccd.edu" &&
      /The QR code reads https:\/\/map\.rccd\.edu\/\./.test(rem.textContent) && /On the slide, just below it: “MAP Website”/.test(rem.textContent), qrField.value + " / " + aiCalls.length);
    const slides = rem.querySelectorAll(".lib-remslide");
    check("(16) each picture shows its slide to its left, the picture outlined", slides.length === 2 && slides[0].querySelectorAll(".lib-remhit").length === 1 && /Slide 1 as laid out, the picture outlined/.test(slides[0].getAttribute("aria-label")) &&
      slides[0].parentNode.nextElementSibling.classList.contains("lib-remthumb"));
    click(m.w, rem.querySelector("[data-remzoom]"));
    check("(16) Larger slide draws the slide across the item, and Smaller slide puts it back", !!doc.querySelector(".lib-rembig .lib-remslide") && doc.querySelector("[data-remzoom]").getAttribute("aria-expanded") === "true" && /Smaller slide/.test(doc.querySelector("[data-remzoom]").textContent));
    click(m.w, doc.querySelector("[data-remzoom]"));
    const prog = function () { return (doc.getElementById("lib-remprog") || {}).textContent || ""; };
    check("(16) one bar at the top, a part per area, what the page fixed apart from what is left; a draft counts as fixed from the start (S553)",
      /^1 slide\. Ready for the Chancellor's Office review; the page fixed 4 and 4 checks pass with nothing to fix\. Solid is fixed or passing, striped is yours, gray is left\./.test(prog()) &&
      /Remediation designed to meet WCAG 2\.2 AA, which includes 2\.1 AA, and California Government Code 7405, 11135 and 11546\.7/.test(doc.querySelector(".lib-rem .lib-kicker").textContent) && /Alt text \(WCAG 1\.1\.1\): 2 fixed, done/.test(prog()) &&
      /Document title \(WCAG 2\.4\.2\): 1 fixed, done/.test(prog()) && /Language \(WCAG 3\.1\.1\): 1 fixed, done/.test(prog()) && /Reading order \(WCAG 1\.3\.2\): passes/.test(prog()) && /Color contrast \(WCAG 1\.4\.3\): passes/.test(prog()) &&
      doc.querySelectorAll("#lib-remprog .bar").length === 7 && !doc.querySelector(".lib-rem .lib-remhead .lib-line"), prog());
    // Each check's words go to its first item left; a check the page fixed goes to its line in Fixed for you.
    click(m.w, doc.querySelector("#lib-remprog button[data-remgoto=alt]"));
    check("(16) a check's words link to its first item, its field focused", doc.activeElement === doc.querySelector("[data-remtext]") && doc.querySelectorAll("#lib-remprog button.n").length === 3 && /^Alt text \(WCAG 1\.1\.1\): 2 fixed, done$/.test(doc.querySelector("#lib-remprog button[data-remgoto=alt]").textContent));
    click(m.w, doc.querySelector("#lib-remprog .bar[data-remgoto=lang]"));
    check("(16) the bar's part is a link too, and a fixed check goes to its line in Fixed for you", doc.activeElement && /^lib-remfix-/.test(doc.activeElement.id) && /Language set/.test(doc.activeElement.textContent) && !doc.querySelector("#lib-remprog [data-remgoto=order]"), doc.activeElement && doc.activeElement.id);
    // No Keep and no Keep all (Sam, 2026-11-02): every draft is in the file from the start,
    // and an edit moves the item from the page's count to the person's.
    const qf = doc.querySelectorAll("[data-remtext]")[1];
    qf.value = "QR code to the MAP website, map.rccd.edu"; qf.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("(16) an edit counts as the person's, the rest as the page's, and the area says done", /^1 slide\. Ready for the Chancellor's Office review; the page fixed 3, you have done 1 and 4 checks pass with nothing to fix\./.test(prog()) && /Alt text \(WCAG 1\.1\.1\): 1 fixed, 1 by you, done/.test(prog()) &&
      doc.querySelector("#lib-remprog .bar[data-remgoto=alt] .you").style.width === "50%" && doc.querySelector("#lib-remprog .bar[data-remgoto=alt] .auto").style.width === "50%", prog());
    // Draft from the picture still drafts one picture again, on a press.
    click(m.w, doc.querySelector("[data-remai]"));
    const drafted = function (n) { return (aiCalls.length > 1 && !/Reading the picture/.test(doc.querySelector("[data-remai]").textContent)) || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return drafted(n - 1); }); };
    return drafted(200);
  }).then(function () {
    check("(16) Redraft from the slide asks again for that one picture, and says what goes", aiCalls.length === 2 && /Redraft from the slide/.test(doc.querySelector("[data-remai]").textContent) &&
      /Each draft sends one picture and its slide's words to Claude/.test(doc.querySelector(".lib-rem").textContent));
    const alt = doc.querySelector("[data-remtext]");
    const rem = doc.querySelector(".lib-rem");
    alt.value = "Bar chart: units by college"; alt.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    let downloaded = null;
    m.w.URL.createObjectURL = function () { return "blob:remediated"; };
    m.w.URL.revokeObjectURL = function () {};
    m.w.HTMLAnchorElement.prototype.click = function () { downloaded = this.download; };
    check("(16) the last step says what it does: Download the remediated file", rem.querySelector("[data-remgo]").textContent.trim() === "Download the remediated file");
    click(m.w, rem.querySelector("[data-remgo]"));
    const until = function (n) { return downloaded || n <= 0 ? Promise.resolve(downloaded) : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return until(n - 1); }); };
    return until(200);
  }).then(function (downloaded) {
    check("(16) Download the remediated file hands back the file under the original's name, the date code kept", downloaded === "20261030_Webinar_Remediated.pptx", String(downloaded));
    check("(16) and says what it wrote", /2 alt texts, 0 marked decorative/.test(m.root.textContent), (m.root.querySelector(".lib-msg") || {}).textContent);
    const patch = writes.filter(function (w) { return w.method === "PATCH"; }).pop();
    check("(16) the download notes the fixes on that record and opens its form for the link", !!patch && /id=eq\.rem\d+/.test(patch.url) && patch.body.file_name === "20261030_Webinar_Remediated.pptx" && patch.body.remediation === "remediated" &&
      /^Remediated in the Library on \d{4}-\d{2}-\d{2}: /.test(patch.body.note) && !!doc.getElementById("lib-addform") && m.M._state.formFor === patch.url.split("id=eq.")[1] &&
      /It is in the Library as a Draft, Webinar, with no link yet/.test(m.root.textContent), JSON.stringify(patch));
    // The main page counts and filters the files in remediation and remediated.
    // (The stand-in server keeps the record this run wrote; set it aside to count from a known list.)
    m.M._state.rows = m.M._state.rows.filter(function (r) { return !r.remediation; });
    const base = m.M._state.rows[0];
    m.M._state.rows = m.M._state.rows.concat([Object.assign({}, base, { id: "remA", slug: "rem-a", title: "Remediating A", remediation: "in_remediation" }),
      Object.assign({}, base, { id: "remB", slug: "rem-b", title: "Remediated B", remediation: "remediated" }), Object.assign({}, base, { id: "remC", slug: "rem-c", title: "Remediated C", remediation: "remediated" })]);
    m.M._state.form = null; m.M._state.formFor = null; m.M.render();
    const remBox = function (k) { return doc.querySelector('.lib-flag[data-flag="' + k + '"]'); };
    check("(16) a Remediation group counts the files in remediation and remediated", /^Remediation$/.test(doc.getElementById("lib-remflags-h").textContent) &&
      remBox("in_remediation").textContent === "1in remediation" && remBox("remediated").textContent === "2remediated", remBox("in_remediation") && remBox("in_remediation").textContent);
    click(m.w, remBox("remediated"));
    check("(16) its box filters the list to those files", m.M._state.flag === "remediated" && /Remediated B/.test(m.root.textContent) && /Remediated C/.test(m.root.textContent) && !/Remediating A/.test(m.root.textContent));
    click(m.w, remBox("remediated"));
    check("(16) the schema adds remediation, re-runnable and checked", /add column if not exists remediation text/.test(SQL) && /cpl_library_remediation_ck/.test(SQL));
    m.M._state.formFor = (writes.filter(function (w) { return w.method === "PATCH"; }).pop().url.split("id=eq.")[1]);
    click(m.w, doc.querySelector("[data-remfile]"));
    check("(16) File it in the Library opens that same record's form, for its link", !!doc.getElementById("lib-addform") && !!doc.getElementById("la-url") && /^rem\d+$/.test(m.M._state.formFor || ""), m.M._state.formFor);
    // Turned off, nothing goes to Claude, and each draft comes from the slide's own words.
    return remDeck();
  }).then(function (buf) {
    const before = aiCalls.length;
    drop({ name: "20261030_Webinar.pptx", arrayBuffer: function () { return Promise.resolve(buf); } });
    doc.getElementById("lc-autodraft").checked = false;
    doc.getElementById("lc-autodraft").dispatchEvent(new m.w.Event("change", { bubbles: true }));
    keepKind(doc);
    click(m.w, doc.getElementById("lib-go"));
    const ready2 = function (n) { return doc.querySelector("[data-remgo]") || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return ready2(n - 1); }); };
    return ready2(300).then(function () { return new Promise(function (r) { setTimeout(r, 60); }); }).then(function () {
      check("(16) with drafting turned off, no picture goes to Claude, and the draft is the slide's title", aiCalls.length === before && doc.querySelector("[data-remtext]").value === "Where the funding goes", doc.querySelector("[data-remtext]").value);
      // Remediate another file, from the report itself; it asks first when answers would go.
      const next = doc.getElementById("lc-file-next");
      check("(16) the report offers Remediate another file beside Close, every kind it reads", !!next && /Remediate another file/.test(doc.querySelector('label[for="lc-file-next"]').textContent) && next.getAttribute("accept") === ".pptx,.pptm,.ppsx,.docx,.docm,.xlsx,.xlsm,.pdf");
      const f0 = doc.querySelector("[data-remtext]"); f0.value = "Where the funding goes, by college"; f0.dispatchEvent(new m.w.Event("input", { bubbles: true }));
      let asked = 0;
      m.w.confirm = function () { asked++; return false; };
      const choose = function (name) {
        const el = doc.getElementById("lc-file-next");
        Object.defineProperty(el, "files", { configurable: true, value: [{ name: name, arrayBuffer: function () { return Promise.resolve(buf); } }] });
        el.dispatchEvent(new m.w.Event("change", { bubbles: true }));
      };
      choose("20261029_Other.pptx");
      check("(16) with an edited answer not yet downloaded, it asks, and No keeps this report", asked === 1 && doc.getElementById("lib-rem-h").textContent === "20261030_Webinar.pptx");
      m.w.confirm = function () { asked++; return true; };
      choose("20261029_Other.pptx");
      const opened = function (n) { return (doc.querySelector("[data-remgo]") && doc.getElementById("lib-rem-h").textContent === "20261029_Other.pptx") || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return opened(n - 1); }); };
      return opened(300).then(function () {
        check("(16) Yes opens the next file's report in place", asked === 2 && doc.getElementById("lib-rem-h").textContent === "20261029_Other.pptx" && !!doc.querySelector("[data-remgo]"));
      });
    });
  }).then(function () {
    drop({ name: "20261029_College_Awards.xlsx" });
    check("(16) a dropped workbook offers Keep the original file type (S514)", offersKeep(doc));
    drop({ name: "Old_Deck.ppt" });
    check("(16) an older .ppt names the step: save it as .pptx in PowerPoint (S553)", !doc.getElementById("lc-use-remediate") && /In PowerPoint choose File, Save As, PowerPoint Presentation \(\.pptx\)/.test((doc.getElementById("lc-whynot") || {}).textContent || ""), (doc.getElementById("lc-whynot") || {}).textContent);
    drop({ name: "Macros.pptm" });
    check("(16) a macro-enabled deck is offered Keep the original file type, with the speaker-notes question", offersKeep(doc) && !!doc.getElementById("lc-notes"));
    drop({ name: "Photo.png" });
    check("(16) a picture is not offered Remediate, and the panel says why", !doc.getElementById("lc-use-remediate") && /This is a picture\. A picture is remediated where it is used/.test((doc.getElementById("lc-whynot") || {}).textContent || ""), (doc.getElementById("lc-whynot") || {}).textContent);
    // Sam, 2026-12-15: a dropped file has no File it as is (it asked for a link the Library no longer uses); it is
    // always a document to draft from, and the old filing form never opens for it.
    check("(16) a dropped file offers no File it as is and opens no filing form",
      !doc.getElementById("lc-use-asis") && m.M._state.use === "background" && !doc.getElementById("lib-addform"));
    drop({ name: "notes.txt", text: function () { return Promise.resolve("Eight projects funded."); } });
    // The Kind picked for the deck above (Keep the original file type) stays until it is changed: the old File it as is
    // form used to clear it, and a dropped file no longer goes there (Sam, 2026-12-15).
    doc.getElementById("ls-kind").value = "";
    doc.getElementById("lc-instr").value = "A visual of the eight projects";
    doc.getElementById("ls-title").value = "The eight projects";
    click(m.w, doc.getElementById("lib-go"));
    return settle();
  }).then(function () {
    const nb = (writes.filter(function (w) { return w.method === "POST" && /cpl_library$/.test(w.url) && w.body.status === "requested"; }).pop() || { body: {} }).body;
    const src = nb.sources || [];
    check("(16) a text file used as background is read here into the saved request's documents", src.length === 1 && src[0].text === "Eight projects funded." && src[0].title === "notes", JSON.stringify(src));
    check("(16) the instructions name the kind", nb.kind === "visual");
    // (16) A PDF (S513, S553): Remediate writes its language and title display here and
    // hands the file back; its tags are its source's, named with the record that may hold it.
    const pdf = makePdf({ creator: "Microsoft PowerPoint", title: "Update to the Board of Governors" });
    drop({ name: "20260716_Update_to_the_Board_of_Governors.pdf", arrayBuffer: function () { return Promise.resolve(pdf); } });
    check("(16) a dropped PDF offers Keep the original file type", offersKeep(doc));
    keepKind(doc);
    click(m.w, doc.getElementById("lib-go"));
    const shown = function (n) { return doc.querySelector(".lib-rem [data-remgo]") || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return shown(n - 1); }); };
    return shown(200);
  }).then(function () {
    const rem = doc.querySelector(".lib-rem"), t = rem ? rem.textContent : "";
    check("(16) the PDF's language and title display are fixed for you, and the title it carries is kept", /Fixed for you \(2\)/.test(t) && /Language set to English \(United States\)/.test(t) && /show its title in a reader's title bar/.test(t) && !/Document title set/.test(t), t.slice(0, 500));
    check("(16) its tags need its source: the words, the export steps; the checks an untagged PDF cannot take are not shown passing", /Needs you \(1\)/.test(t) && /Not tagged/.test(t) && /It was made from a PowerPoint deck \(Microsoft PowerPoint\)/.test(t) && /Create PDF\/XPS/.test(t) &&
      /Tags \(WCAG 1\.3\.1\): 1 left/.test(t) && !/Alt text \(WCAG/.test(t) && /Text, not pictures of it \(WCAG 1\.4\.5\): passes/.test(t) && /Done at its source, and the PDF exported again with tags/.test(t), t.slice(0, 900));
    const a = rem && rem.querySelector('a[href="https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/presentations/b.pptx"]');
    check("(16) the Library record whose title matches is named as its likely source", !!a && a.textContent === "Update to the Board of Governors");
    check("(16) it offers the source .pptx, and Download the remediated file", !!rem.querySelector('label[for="lc-file"]') && /Choose the source \.pptx/.test(t) && !!rem.querySelector("[data-remgo]") && /written into the PDF here/.test(t));
    const pdfRec = writes.filter(function (w) { return w.method === "POST" && w.body.file_name === "20260716_Update_to_the_Board_of_Governors.pdf"; });
    check("(16) a PDF opened for remediation is in the Library too, as a Draft with no link", pdfRec.length === 1 && pdfRec[0].body.status === "draft" && pdfRec[0].body.home === "not_filed");
    let downloaded = null;
    m.w.HTMLAnchorElement.prototype.click = function () { downloaded = this.download; };
    click(m.w, rem.querySelector("[data-remgo]"));
    const until = function (n) { return downloaded || n <= 0 ? Promise.resolve(downloaded) : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return until(n - 1); }); };
    return until(200);
  }).then(function (downloaded) {
    check("(16) the remediated PDF comes back under the original's name, and the message says what was written", downloaded === "20260716_Update_to_the_Board_of_Governors_Remediated.pdf" &&
      /Written into the PDF: its language, the title shown in place of the file name\./.test(m.root.textContent), String(downloaded) + " / " + ((m.root.querySelector(".lib-msg") || {}).textContent || ""));
    const patch = writes.filter(function (w) { return w.method === "PATCH"; }).pop();
    check("(16) the PDF's record notes the remediation", !!patch && patch.body.remediation === "remediated" && patch.body.file_name === "20260716_Update_to_the_Board_of_Governors_Remediated.pdf", JSON.stringify(patch && patch.body));
    m.w.close(); // ends the download's one-minute revoke timer with the window
  });
});

// ── (17) Each slide an item names, drawn beside it (Sam, 2026-10-29) ─────
// "Is it possible to show the slides next to the problem item with these notes so the
// ppt doesn't need to be opened separately?" and "another example is the blank title box
// on slide 12 where it would be good to see the slide next to it."
function slidesDeck() {
  const JSZip = require("../jszip.min.js"), z = new JSZip();
  const ns = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const box = function (id, y, words, rPr) {
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="TextBox ' + id + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="600000" y="' + y + '"/><a:ext cx="4000000" cy="400000"/></a:xfrm></p:spPr>' +
      '<p:txBody><a:bodyPr/><a:p><a:r><a:rPr sz="1400"' + (rPr || "/>") + '<a:t>' + words + '</a:t></a:r></a:p></p:txBody></p:sp>';
  };
  const title = function (words) {
    return '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="600000" y="200000"/><a:ext cx="10000000" cy="900000"/></a:xfrm></p:spPr>' +
      '<p:txBody><a:bodyPr/>' + (words ? '<a:p><a:r><a:rPr/><a:t>' + words + '</a:t></a:r></a:p>' : '<a:p><a:endParaRPr/></a:p>') + '</p:txBody></p:sp>';
  };
  const slide = function (body) { return '<p:sld ' + ns + '><p:cSld><p:spTree>' + body + '</p:spTree></p:cSld></p:sld>'; };
  z.file("docProps/core.xml", '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title></dc:title></cp:coreProperties>');
  // Slide 1: a title and ten text boxes, so its reading order is asked for.
  let crowd = title("The Summit's agenda");
  for (let i = 0; i < 10; i++) crowd += box(10 + i, 1200000 + i * 450000, "Item " + (i + 1));
  z.file("ppt/slides/slide1.xml", slide(crowd));
  // Slide 2: a title box left blank, and light gray words on white.
  z.file("ppt/slides/slide2.xml", slide(title("") + box(5, 2000000, "Metric:", '><a:solidFill><a:srgbClr val="CCCCCC"/></a:solidFill></a:rPr>')));
  // Slide 3: no title box at all.
  z.file("ppt/slides/slide3.xml", slide(box(5, 2000000, "Questions?")));
  // A layout, master and theme behind them, so contrast is measured.
  const rel = function (target) { return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="x" Target="' + target + '"/></Relationships>'; };
  [1, 2, 3].forEach(function (k) { z.file("ppt/slides/_rels/slide" + k + ".xml.rels", rel("../slideLayouts/slideLayout1.xml")); });
  z.file("ppt/slideLayouts/slideLayout1.xml", '<p:sldLayout ' + ns + '><p:cSld><p:spTree/></p:cSld></p:sldLayout>');
  z.file("ppt/slideLayouts/_rels/slideLayout1.xml.rels", rel("../slideMasters/slideMaster1.xml"));
  z.file("ppt/slideMasters/slideMaster1.xml", '<p:sldMaster ' + ns + '><p:cSld><p:spTree/></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2"/></p:sldMaster>');
  z.file("ppt/slideMasters/_rels/slideMaster1.xml.rels", rel("../theme/theme1.xml"));
  z.file("ppt/theme/theme1.xml", '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:themeElements><a:clrScheme name="t"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1></a:clrScheme></a:themeElements></a:theme>');
  return z.generateAsync({ type: "uint8array" }).then(function (u8) { return u8.buffer; });
}
block("(17)", function () {
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method && init.method !== "GET") return response(201, [Object.assign({ id: "rem17" }, JSON.parse(init.body || "{}"))]);
    return response(200, ROWS);
  } });
  const doc = m.w.document;
  return Promise.resolve(m.M.activate()).then(settle).then(slidesDeck).then(function (buf) {
    m.w.JSZip = require("../jszip.min.js");
    m.w.CPL_REMEDIATE = require("../library_remediate.js");
    m.w.URL.createObjectURL = function () { return "blob:pic"; };
    m.w.URL.revokeObjectURL = function () {};
    const ev = new m.w.Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "dataTransfer", { value: { files: [{ name: "20261030_Agenda.pptx", arrayBuffer: function () { return Promise.resolve(buf); } }] } });
    doc.getElementById("lib-drop").dispatchEvent(ev);
    keepKind(doc);
    click(m.w, doc.getElementById("lib-go"));
    const ready = function (n) { return doc.querySelector("[data-remgo]") || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return ready(n - 1); }); };
    return ready(300);
  }).then(function () {
    const need = function (id) { return doc.getElementById("lib-remneed-" + id); };
    const t2 = need("t2"), c2 = need("c2-1"), ro = need("ro"), tp = need("t3");
    check("(17) the report holds the blank title, the contrast, the reading order and the missing title", !!t2 && !!c2 && !!ro && !!tp, m.M._state.rem && JSON.stringify(m.M._state.rem.report.needs.map(function (n) { return [n.id, n.slide, n.slides, (n.text || n.label || "").slice(0, 60)]; })));
    if (!t2 || !c2 || !ro || !tp) return;
    const s2 = t2.querySelector(".lib-remside .lib-remslide");
    check("(17) a blank title box shows its slide to its left, the empty box outlined", !!s2 && /^Slide 2 as laid out, its empty title box outlined$/.test(s2.getAttribute("aria-label")) &&
      s2.querySelectorAll(".lib-remhit").length === 1 && s2.parentNode.nextElementSibling.classList.contains("lib-field"), s2 && s2.getAttribute("aria-label"));
    // The blank title is drafted from the slide's own words, kept off the slide, and in the file from the start (S553).
    const tIn = t2.querySelector("[data-remtext]"), tOff = t2.querySelector("[data-remoff]");
    check("(17) a blank title is drafted from the slide's words, its box kept off the slide, already applied, under Remediated for you", !!tIn && tIn.value === "Metric:" && !!tOff && tOff.checked &&
      !t2.querySelector("[data-remkeep]") && /Drafted from the largest words in the slide's top half; it is in the file you download/.test(t2.textContent) &&
      /^Remediated for you, to edit as needed \(\d+\)$/.test(t2.closest("ul").previousElementSibling.textContent) && /^Needs you \(1\)$/.test(ro.closest("ul").previousElementSibling.textContent), tIn && tIn.value);
    tOff.checked = false; tOff.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    check("(17) the off-the-slide box is the person's to clear", m.M._state.rem.answers.t2.off === false);
    const sc = c2.querySelector(".lib-remside .lib-remslide");
    check("(17) text below AA shows its slide, the words outlined, drawn in their own color", !!sc && /the text below AA outlined/.test(sc.getAttribute("aria-label")) && sc.querySelectorAll(".lib-remhit").length === 1 &&
      Array.prototype.some.call(sc.querySelectorAll("span"), function (x) { return x.textContent === "Metric:" && /color:\s*(#CCCCCC|rgb\(204, 204, 204\))/i.test(x.getAttribute("style")); }));
    const order = ro.querySelectorAll(".lib-remstrip .lib-remslide");
    const nums = order.length ? Array.prototype.map.call(order[0].querySelectorAll(".lib-remord"), function (x) { return x.textContent; }).join(",") : "";
    check("(17) a crowded slide is drawn under its item, each item numbered in the order a screen reader meets it", order.length === 1 && nums === "1,2,3,4,5,6,7,8,9,10,11" &&
      /each item numbered in the order a screen reader meets it/.test(order[0].getAttribute("aria-label")) && /The numbers on each slide below show the order/.test(ro.textContent), nums);
    check("(17) its reading order can be checked here", /Checked here or in PowerPoint/.test(ro.textContent));
    // A slide with no title box (Sam: "yes, add the title boxes to slides with none") asks for its title here.
    const tps = tp.querySelector(".lib-remside .lib-remslide"), tpIn = tp.querySelector("[data-remtext]"), tpOff = tp.querySelector("[data-remoff]");
    check("(17) a slide with no title box shows its slide, drafts its title, and keeps the new box off the slide", !!tps && /^Slide 3 as laid out$/.test(tps.getAttribute("aria-label")) &&
      /Slide 3 has no title box; the page adds one with the title you keep here/.test(tp.textContent) && !!tpIn && tpIn.value === "Questions?" && !!tpOff && tpOff.checked && !/PowerPoint/.test(tp.textContent), tp.textContent.slice(0, 300));
    click(m.w, ro.querySelector('[data-remzoom="ro"][data-remat="1"]'));
    const ro2 = need("ro");
    check("(17) a slide's number shows it larger, and again puts it back", !!ro2.querySelector(".lib-rembig .lib-remslide") && ro2.querySelector('[data-remat="1"]').getAttribute("aria-expanded") === "true" && doc.activeElement === ro2.querySelector('[data-remat="1"]'));
    click(m.w, ro2.querySelector('[data-remat="1"]'));
    check("(17) Smaller", !need("ro").querySelector(".lib-rembig"));
    click(m.w, need("t2").querySelector("[data-remzoom]"));
    check("(17) Larger slide on the blank title draws it across the item", !!need("t2").querySelector(".lib-rembig .lib-remslide") && /Smaller slide/.test(need("t2").querySelector("[data-remzoom]").textContent));
  });
});

// ── (18) Speaker notes: keep them, a script below, or a script in their place (Sam, 2026-10-29) ──
// "can you add a prompt once someone uploads a ppt for revision or remediation (maybe in the
// instructions window) to ask if they have notes that they want to preserve and the option for
// you to add a script below or replacing their notes?"
block("(18)", function () {
  const scriptCalls = [], writes = [];
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (/functions\/v1\/slide-script-draft/.test(url)) {
      const b = JSON.parse(init.body); scriptCalls.push({ headers: init.headers, body: b });
      return response(200, { script: "On slide " + b.slide + " we cover " + (b.title || "the agenda") + "." });
    }
    if (init && init.method && init.method !== "GET") { writes.push({ url: url, method: init.method, body: JSON.parse(init.body || "{}") }); return response(201, [Object.assign({ id: "rem18" }, JSON.parse(init.body || "{}"))]); }
    return response(200, ROWS);
  } });
  const doc = m.w.document;
  const drop = function (name, buf) {
    const ev = new m.w.Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "dataTransfer", { value: { files: [{ name: name, arrayBuffer: function () { return Promise.resolve(buf); } }] } });
    doc.getElementById("lib-drop").dispatchEvent(ev);
  };
  let deck;
  return Promise.resolve(m.M.activate()).then(settle).then(slidesDeck).then(function (buf) {
    deck = buf;
    m.w.JSZip = require("../jszip.min.js");
    m.w.CPL_REMEDIATE = require("../library_remediate.js");
    m.w.URL.createObjectURL = function () { return "blob:pic"; };
    m.w.URL.revokeObjectURL = function () {};
    drop("20261030_Agenda.pptx", deck);
    const ask = doc.getElementById("lc-notes");
    check("(18) a dropped deck asks about its speaker notes, keeping them by default", !!ask && /does the deck have notes you want to keep/.test(ask.textContent) &&
      doc.getElementById("lc-notes-keep").checked && /Keep my notes and add Claude's script below them/.test(ask.textContent) && /Replace my notes with Claude's script/.test(ask.textContent) &&
      /never ask for one on a deck that shows a student's record/.test(ask.textContent));
    // As background, the choice rides in the brief to the session that makes the new deck.
    doc.getElementById("lc-notes-replace").checked = true;
    doc.getElementById("lc-notes-replace").dispatchEvent(new m.w.Event("change", { bubbles: true }));
    doc.getElementById("lc-instr").value = "A deck for the webinar from this one";
    doc.getElementById("ls-title").value = "Webinar deck";
    const before18 = writes.length;
    click(m.w, doc.getElementById("lib-go"));
    // The deck's words are read first (Sam, 2026-11-10), so the POST follows a read.
    const posted = function (n) { return writes.slice(before18).some(function (x) { return x.method === "POST"; }) || n <= 0 ? settle() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return posted(n - 1); }); };
    return posted(200).then(function () {
    const w18 = writes.slice(before18).filter(function (x) { return x.method === "POST"; })[0] || { body: {} };
    check("(18) as background, the saved brief says what to do with the source deck's notes",
      ((w18.body.brief || {}).shape || "") === "The Chancellor's Office template, with a speaker script in each slide's notes in place of the source deck's notes", JSON.stringify(w18.body.brief || {}));
    check("(18) ⭐ and the deck's words go with it, slide by slide (Sam, 2026-11-10: the dropped file \"apparently didn't upload\")",
      (w18.body.sources || []).some(function (x) { return /^Slide 1\n/.test(x.text || "") && /Slide 3\n[\s\S]*Questions\?/.test(x.text || ""); }), JSON.stringify(w18.body.sources || []).slice(0, 300));
    return settle();
    }).then(function () {
    // A document is asked nothing about notes.
    drop("20261030_Memo.docx", deck);
    check("(18) a document is not asked about speaker notes", !doc.getElementById("lc-notes"));
    // Remediate with a script below the notes.
    drop("20261030_Agenda.pptx", deck);
    doc.getElementById("lc-autodraft").checked = false;
    doc.getElementById("lc-autodraft").dispatchEvent(new m.w.Event("change", { bubbles: true }));
    doc.getElementById("lc-notes-below").checked = true;
    doc.getElementById("lc-notes-below").dispatchEvent(new m.w.Event("change", { bubbles: true }));
    keepKind(doc);
    click(m.w, doc.getElementById("lib-go"));
    const ready = function (n) { return scriptCalls.length >= 3 && doc.querySelector('[data-remscript="3"]') && doc.querySelector('[data-remscript="3"]').value || n <= 0 ? settle() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return ready(n - 1); }); };
    return ready(300);
    });
  }).then(function () {
    const sec = doc.querySelector(".lib-remnotes");
    check("(18) the report holds a script for each slide, said to go below the notes", !!sec && /Speaker notes: Claude's script below your notes \(3\)/.test(sec.textContent) && sec.querySelectorAll("[data-remscript]").length === 3, sec && sec.textContent.slice(0, 200));
    if (!sec) return;
    const c3 = scriptCalls.filter(function (c) { return c.body.slide === 3; })[0] || { body: {}, headers: {} };
    check("(18) each slide goes to slide-script-draft with the team phrase, its number, its words and the mode", scriptCalls.length === 3 && c3.headers["x-team-pass"] === "p" && c3.body.of === 3 &&
      c3.body.words === "Questions?" && c3.body.mode === "below" && c3.body.deck === "Agenda" && c3.body.title === "Questions?", JSON.stringify(c3.body));
    check("(18) each script lands in its box, its slide drawn beside it", doc.querySelector('[data-remscript="1"]').value === "On slide 1 we cover The Summit's agenda." &&
      !!doc.querySelector("#lib-remnote-1 .lib-remside .lib-remslide") && /Redraft the script/.test(doc.querySelector("#lib-remnote-1").textContent));
    const box = doc.querySelector('[data-remscript="2"]');
    box.value = "My own script."; box.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("(18) a person's edit is the script the download writes", m.M._state.rem.scripts[2] === "My own script." && m.M._state.rem.touched === true);
    click(m.w, doc.querySelector('[data-remscriptai="2"]'));
    return settle().then(settle).then(function () {
      check("(18) Redraft asks Claude again for that slide, with the title drafted for its blank title box", scriptCalls.length === 4 && scriptCalls[3].body.slide === 2 && doc.querySelector('[data-remscript="2"]').value === "On slide 2 we cover Metric:." && scriptCalls[3].body.title === "Metric:", doc.querySelector('[data-remscript="2"]').value);
    });
  });
});

// ── (19) Revise and remediate from the one box (Sam, 2026-10-29; mockup Version 21) ──
// "could be as simple as choosing an existing item in the drop box". Sam's ELL revision
// never reached its record: Regenerate's box took 4,000 characters, the column takes 600,
// and the refusal printed far above the card. The box now finds the piece (picked by a
// label naming its kind, its link pasted, or a page named for it dropped), keeps long
// instructions whole as a document, reads a Word file's words, and holds Edit, a new
// version and background in the same place.
block("(19)", function () {
  const writes = [];
  const rows = JSON.parse(JSON.stringify(PROJ_ROWS));
  rows[0].sources = [{ title: "ELL IET Ideas", url: "https://claude.ai/artifact/x", text: null, added_by: "Sam", added_on: "2026-10-23" }];
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method && init.method !== "GET") {
      const body = JSON.parse(init.body || "{}");
      writes.push({ url: url, body: body });
      // The fake table keeps a PATCH, as the real one does, so the next read sees it.
      const hit = /cpl_library\?id=eq\.([\w-]+)$/.exec(url);
      if (init.method === "PATCH" && hit) rows.forEach(function (r) { if (r.id === hit[1]) Object.assign(r, body); });
      return response(200, [{}]);
    }
    return response(200, rows);
  } });
  const JSZip = require("../jszip.min.js");
  m.w.JSZip = JSZip;
  const doc = m.w.document;
  const drop = function (file) {
    const ev = new m.w.Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "dataTransfer", { value: { files: [file] } });
    doc.getElementById("lib-drop").dispatchEvent(ev);
  };
  const type = function (id, v) { const n = doc.getElementById(id); n.value = v; n.dispatchEvent(new m.w.Event("input", { bubbles: true })); };
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const opts = Array.prototype.map.call(doc.querySelectorAll("#lib-pieces option"), function (o) { return o.value; });
    check("(19) ⭐ the picker names each piece's kind, so the visual and its document read apart",
      opts.indexOf("ELL IET CPL Starting Points (Visual, Version 2)") >= 0 && opts.indexOf("ELL IET CPL Ideas (Document)") >= 0, JSON.stringify(opts));
    type("lc-piece", "ELL IET CPL Starting Points (Visual, Version 2)");
    const cbox = function () { return m.root.querySelector('form[data-cboxform="p1"]'); };
    check("(19) choosing one opens its card's box, its documents listed, the finder emptied (Version 22)",
      !!cbox() && /Edit this page: ELL IET CPL Starting Points/.test(cbox().textContent) && /ELL IET Ideas/.test(cbox().querySelector(".lib-srcs").textContent) &&
      doc.getElementById("lc-piece").value === "" && doc.activeElement === doc.getElementById("cb-instr-p1"));
    check("(19) the top box no longer offers the four radios", !doc.getElementById("lc-pu-revise") && !doc.getElementById("lc-pu-details"));
    check("(19) a public piece drafts on its card, and the box says the public copy stays until replaced",
      /Revise the draft/.test(cbox().querySelector("button.lib-btn.primary").textContent) && /Version 2 stays public until you replace it/.test(cbox().textContent) && !cbox().querySelector("select"));
    click(m.w, cbox().querySelector('[data-cboxcancel="p1"]'));
    check("(19) Cancel closes the box", !cbox());
    type("lc-link", "https://cpl-initiative.github.io/cpl-project-tracker/library/ell-iet/");
    check("(19) pasting a piece's own link opens its card's box", !!cbox() && doc.getElementById("lc-link").value === "");
    click(m.w, cbox().querySelector('[data-cboxcancel="p1"]'));
    drop({ name: "20261023_ELL_IET_CPL_Starting_Points_2.html", text: function () { return Promise.resolve("<html></html>"); } });
    check("(19) dropping the page named for a piece opens its card's box, rather than starting a second record", !!cbox() && !m.M._state.pick);
    const z = new JSZip();
    z.file("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      "<w:p><w:r><w:t>Add a table to each grantee card.</w:t></w:r></w:p>" +
      '<w:p><w:r><w:t xml:space="preserve">Name the </w:t></w:r><w:r><w:t>college courses.</w:t></w:r></w:p></w:body></w:document>');
    return z.generateAsync({ type: "uint8array" }).then(function (u8) {
      click(m.w, cbox().querySelector('[data-cbdocs="p1"]'));
      const inp = doc.getElementById("cb-file-p1");
      Object.defineProperty(inp, "files", { value: [{ name: "ELL revision notes.docx", arrayBuffer: function () { return Promise.resolve(u8.buffer); } }], configurable: true });
      inp.dispatchEvent(new m.w.Event("change", { bubbles: true }));
      // Wait on the read itself, never a fixed count of ticks (S522).
      const read = function (n) { return (m.M._state.src.cb || []).some(function (x) { return x.title === "ELL revision notes"; }) || n <= 0 ? settle() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return read(n - 1); }); };
      return read(300);
    });
  }).then(function () {
    const cb = m.M._state.src.cb || [];
    check("(19) ⭐ a Word file added in the box is read here into a document to work from",
      /ELL revision notes/.test(m.root.querySelector('form[data-cboxform="p1"] .lib-srcs').textContent) &&
      cb.some(function (x) { return x.title === "ELL revision notes" && x.text === "Add a table to each grantee card.\nName the college courses."; }), JSON.stringify(cb));
    const long = new Array(41).join("Revise each grantee card. ").trim();
    doc.getElementById("cb-instr-p1").value = long;
    submit({ w: m.w, root: m.root }, 'form[data-cboxform="p1"]');
    const written = function (n) { return writes.length || n <= 0 ? settle() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return written(n - 1); }); };
    return written(300).then(function () { return long; });
  }).then(function (long) {
    const w0 = writes[0] || { body: {}, url: "" }, b = w0.body || {};
    check("(19) ⭐ instructions past the 600-character column are kept whole as a document, and the note points there",
      /id=eq\.p1$/.test(w0.url) && long.length > 600 && (b.refresh_note || "").length <= 600 &&
      /The whole instructions are under Documents to work from\.$/.test(b.refresh_note || "") && b.sources.length === 3 &&
      b.sources.some(function (x) { return /^Instructions from Sam, /.test(x.title) && x.text === long; }) && b.regen.publish === "show", JSON.stringify({ n: (b.sources || []).map(function (x) { return x.title; }), note: (b.refresh_note || "").length, regen: b.regen }));
    check("(19) the column's cap is the schema's", /coalesce\(char_length\(refresh_note\), 0\) <= 600/.test(SQL));
    return settle().then(settle);
  }).then(function () {
    const draftCall = writes.filter(function (x) { return /library-revise-draft/.test(x.url); })[0];
    check("(19) ⭐ one press: the request saves, then Claude drafts it on the card (Sam: \"a note and click revise\")",
      !!draftCall && draftCall.body.id === "p1" && draftCall.body.by === "Sam", JSON.stringify(writes.map(function (x) { return x.url; })));
    openEdit(m, "p2");
    check("(19) Edit the record opens the record's form inside its Details, with no Start",
      !!m.root.querySelector('.lib-details form[data-editform="p2"]') && !m.root.querySelector('#lib-drop form[data-editform="p2"]'));
    // Sam, 2026-11-26: "the file feature is not needed". File a new version left the card; Revise drafts the next one.
    // The Replace engineering (S782, the spec's item 8): Details offers Replace with a new version in its place.
    check("(19) Details offers Replace with a new version, not the old File a new version",
      !m.root.querySelector('[data-newver="p2"]') && !!m.root.querySelector('.lib-details [data-barrep="p2"]') &&
      /^Replace with a new version/.test(m.root.querySelector('.lib-details [data-barrep="p2"]').textContent));
    if (!m.root.querySelector('[data-fromit="p2"]')) click(m.w, m.root.querySelector('[data-toggle="p2"]'));
    click(m.w, m.root.querySelector('[data-fromit="p2"]'));
    doc.getElementById("lc-instr").value = "A deck for the grantee webinar";
    doc.getElementById("ls-title").value = "Grantee webinar";
    const before19 = writes.length;
    click(m.w, doc.getElementById("lib-go"));
    const w19 = writes.slice(before19).filter(function (x) { return /cpl_library$/.test(x.url) && x.body.status === "requested"; })[0] || { body: {} };
    const ls = w19.body.sources || [];
    check("(19) Start something new from it saves at once, the piece's own link first, a deck",
      !doc.getElementById("lib-startform") && w19.body.status === "requested" && ls.length >= 1 && ls[0].url === PROJ_ROWS[1].url && w19.body.kind === "deck", JSON.stringify(w19.body).slice(0, 300));
    check("(19) every row offers its next step: Edit this page, or Change what you asked once a request waits",
      rows.every(function (r) { return /^(Edit this page|Change what you asked)/.test((m.root.querySelector('[data-revise="' + r.id + '"], [data-change="' + r.id + '"]') || {}).textContent || ""); }));
  });
});

// ── (22) A piece's link beside a file: both reach the request (Sam, 2026-11-09) ──
// "I tried adding the link to the previous ELL IEP visual to the new project link box, but it just shot me down
// to the existing ELL IEP project thinking I was wanting to work on it." The jump also cleared the Word file he
// had attached, so the request reached its session with no document. A person who has picked a file or typed
// what to make is making something new: the piece becomes a document to work from and the file stays.
block("(22)", function () {
  const writes = [];
  const rows = JSON.parse(JSON.stringify(PROJ_ROWS));
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method && init.method !== "GET") { writes.push({ url: url, method: init.method, body: JSON.parse(init.body || "{}") }); return response(201, [{ id: "new22" }]); }
    return response(200, rows);
  } });
  const JSZip = require("../jszip.min.js");
  m.w.JSZip = JSZip;
  const doc = m.w.document;
  const type = function (id, v) { const n = doc.getElementById(id); n.value = v; n.dispatchEvent(new m.w.Event("input", { bubbles: true })); };
  const LINK = "https://cpl-initiative.github.io/cpl-project-tracker/library/ell-iet/";
  const z = new JSZip();
  z.file("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
    "<w:p><w:r><w:t>Round 3 funds 20 consortia.</w:t></w:r></w:p></w:body></w:document>");
  return Promise.resolve(m.M.activate()).then(settle).then(function () { return z.generateAsync({ type: "uint8array" }); }).then(function (u8) {
    const ev = new m.w.Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(ev, "dataTransfer", { value: { files: [{ name: "ELL_HP_Grant_Summary.docx", arrayBuffer: function () { return Promise.resolve(u8.buffer); } }] } });
    doc.getElementById("lib-drop").dispatchEvent(ev);
    check("(22) a dropped Word file is picked", !!m.M._state.pick && m.M._state.pick.name === "ELL_HP_Grant_Summary.docx");
    type("lc-link", LINK);
    check("(22) ⭐ a piece's link pasted beside a picked file keeps the file and opens no card",
      !!m.M._state.pick && m.M._state.pick.name === "ELL_HP_Grant_Summary.docx" && !m.M._state.cardBox && doc.getElementById("lc-link").value === "");
    check("(22) the piece is listed as a document to work from, and the file is background, never a remediation",
      (m.M._state.src.ls || []).some(function (x) { return x.url === LINK && /ELL IET CPL Starting Points/.test(x.title); }) && m.M._state.use === "background" &&
      /added as a document to work from/.test(m.root.textContent), JSON.stringify(m.M._state.src.ls));
    doc.getElementById("lc-instr").value = "Adapt the ELL IET visual for the ELL HP grantees";
    doc.getElementById("ls-title").value = "ELL Healthcare Pathways CPL Starting Points";
    click(m.w, doc.getElementById("lib-go"));
    const posted = function (n) { return writes.some(function (w) { return w.method === "POST"; }) || n <= 0 ? settle() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return posted(n - 1); }); };
    return posted(300);
  }).then(function () {
    const post = writes.filter(function (w) { return w.method === "POST"; })[0] || { body: {} };
    const src = post.body.sources || [];
    check("(22) ⭐ the request is saved with the file's words and the piece's link",
      post.body.status === "requested" && src.some(function (x) { return x.text === "Round 3 funds 20 consortia."; }) && src.some(function (x) { return x.url === LINK; }), JSON.stringify(post.body));
    // With the box empty, the link still opens the piece's card, which says how to use it as background.
    type("lc-link", LINK);
    const cb = m.root.querySelector('form[data-cboxform="p1"]');
    check("(22) with nothing picked or typed, the link opens the piece's card and says how to use it as background",
      !!cb && /To use it as background for something new/.test(m.root.textContent));
    m.w.close();
  });
});

Promise.all(pending).then(function () {
  let pass = 0;
  for (const [name, ok, why] of results) {
    console.log((ok ? "  ok  " : "FAIL  ") + name + (!ok && why ? "\n        > " + why : ""));
    if (ok) pass++;
  }
  console.log("\nlibrary.test.js: " + pass + "/" + results.length + " checks passed");
  if (pass !== results.length) process.exit(1);
});

// (12) The Knowledge Base fold and the knowledge rule (Sam, Open Asks Sheet 121 card 1,
// 2026-10-23: fold-rule). The portal is a static frame beside the root; the tab shows it
// on the Knowledge Base view and hides it otherwise. A piece whose substance is
// knowledge without a KB note is a Needs attention flag; a typed note says knowledge.
const KB_ROWS = [
  Object.assign({}, FOR_ROWS[1], { id: "k1", knowledge: true, kb_note: null }),
  Object.assign({}, FOR_ROWS[0], { id: "k2", knowledge: true, kb_note: "methodology/cpl-opportunity-pages.md" }),
  Object.assign({}, FOR_ROWS[2], { id: "k3", knowledge: false, kb_note: null }),
  Object.assign({}, ROWS[4], { id: "k4" })
];
block("(12)", function () {
  const writes = [];
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method) { writes.push({ url: url, body: JSON.parse(init.body) }); return response(201, [{ id: "new" }]); }
    if (/map_colleges/.test(url)) return response(200, MAP_NAMES);
    return response(200, KB_ROWS);
  } });
  const w = m.w, doc = w.document, M = m.M;
  const kb = doc.createElement("div"); kb.id = "library-kb"; kb.hidden = true; kb.innerHTML = '<iframe src="kb-portal/"></iframe>'; doc.body.appendChild(kb);
  // The Cards view by its address here; a bare #library opens the List (Version 22's List, Sam 2026-11-05).
  check("(12) #library/cards opens the Cards", M._viewFromHash() === "cards");
  check("(12) a typed note says knowledge; otherwise the choice", M._knowledgeValue("", "a/note.md") === true && M._knowledgeValue("no", "") === false && M._knowledgeValue("yes", "") === true && M._knowledgeValue("", "") === null);
  check("(12) the flag reads a knowledge piece without a note, and only that",
    M._flagsOf(KB_ROWS[0]).indexOf("kb_note") >= 0 && M._flagsOf(KB_ROWS[1]).indexOf("kb_note") < 0 && M._flagsOf(KB_ROWS[2]).indexOf("kb_note") < 0 && M._flagsOf(KB_ROWS[3]).indexOf("kb_note") < 0);
  return Promise.resolve(M.activate()).then(settle).then(function () {
    check("(12) three views, the Cards pressed at their address", m.root.querySelector('[data-view="cards"]').getAttribute("aria-pressed") === "true" &&
      m.root.querySelector('[data-view="list"]').getAttribute("aria-pressed") === "false" && m.root.querySelector('[data-view="kb"]').getAttribute("aria-pressed") === "false");
    check("(12) the portal stays hidden on the Cards", kb.hidden === true && !!m.root.querySelector("#lib-register"));
    const flag = m.root.querySelector('[data-flag="kb_note"]');
    check("(12) Needs attention counts the one knowledge piece without a note", !!flag && /^1/.test(flag.textContent.trim()) && /knowledge pieces with no KB note/.test(flag.textContent), flag && flag.textContent);
    click(w, m.root.querySelector('[data-view="kb"]'));
    check("(12) Knowledge Base shows the portal and hides the register", kb.hidden === false && !m.root.querySelector("#lib-register") && m.root.querySelector('[data-view="kb"]').getAttribute("aria-pressed") === "true");
    check("(12) the hash carries the view", /#library\/knowledge-base$/.test(w.location.hash), w.location.hash);
    click(w, m.root.querySelector('[data-view="cards"]'));
    check("(12) back to the Cards hides the portal again, at its own address", kb.hidden === true && !!m.root.querySelector("#lib-register") && w.location.hash === "#library/cards");
    M._state.open.k1 = true; M._state.open.k2 = true; M._state.open.k3 = true; M.render();
    const t = function (id) { return doc.getElementById("lib-t-" + id).closest("article").textContent; };
    check("(12) a knowledge piece without a note says what to do", /Its substance is knowledge and no KB note links it yet/.test(t("k1")));
    check("(12) a knowledge piece links its note", /KB note/.test(t("k2")) && /methodology\/cpl-opportunity-pages\.md/.test(t("k2")));
    check("(12) a deck, film or data piece needs none", /no KB note needed/.test(t("k3")));
    M._state.open = { k1: true }; M.render();
    openEdit(m, "k1");
    check("(12) Edit offers Knowledge and KB note", !!doc.getElementById("le-knowledge") && !!doc.getElementById("le-kbnote") && doc.getElementById("le-knowledge").value === "yes");
    doc.getElementById("le-kbnote").value = "reference/dsp-training.md";
    submit(m, 'form[data-editform="k1"]');
    return settle();
  }).then(function () {
    const e = writes.filter(function (x) { return /id=eq\.k1/.test(x.url); })[0];
    check("(12) Save writes the note and knowledge true", !!e && e.body.kb_note === "reference/dsp-training.md" && e.body.knowledge === true, e && JSON.stringify(e.body));
    openAdd(m);
    doc.getElementById("la-url").value = "https://studentrcc.sharepoint.com/x/deck.pptx";
    doc.getElementById("la-title").value = "A deck";
    doc.getElementById("la-knowledge").value = "no";
    submit(m, "#lib-addform");
    return settle();
  }).then(function () {
    const a = writes.filter(function (x) { return !/id=eq\./.test(x.url); })[0];
    check("(12) Add writes knowledge false and no note", !!a && a.body.knowledge === false && a.body.kb_note === null, a && JSON.stringify(a.body));
  });
});

// ── (20) SharePoint is closed to a session (Sam, 2026-11-01) ─────────────
// On the IACA request: "build in a note to the user that sharepoint is not currently
// accessible and offer instructions on what to do instead." The live case is a deck whose
// only file is on SharePoint, with no source to rebuild from and no document to read.
block("(20)", function () {
  const M = loadModule({ phrase: "p", author: "Sam", fetch: function () { return response(200, []); } }).M;
  const SP = "https://studentrcc.sharepoint.com/:p:/r/sites/MilitaryArticulationPlatform/Shared%20Documents/CCCCO/AI/CPLLibrary/IACA.pptx";
  const iaca = { title: "IACA", url: SP, rebuild_from: null, sources: [],
    regen: { publish: "show", requested_at: "2026-10-26T18:57:54.717Z", requested_by: "Crystal Nasio" } };
  check("(20) a request whose only file is on SharePoint is one a run cannot start", M._sharePointOnly(iaca) === true);
  check("(20) a source to rebuild from, a pasted text or a public link lets the run start",
    !M._sharePointOnly(Object.assign({}, iaca, { rebuild_from: "build.py" })) &&
    !M._sharePointOnly(Object.assign({}, iaca, { sources: [{ title: "x", url: null, text: "words" }] })) &&
    !M._sharePointOnly(Object.assign({}, iaca, { sources: [{ title: "x", url: "https://example.org/a.pdf", text: null }] })) &&
    !M._sharePointOnly(Object.assign({}, iaca, { url: "https://example.org/a.pdf" })));
  const w = M._regenWords(iaca);
  check("(20) ⭐ its card says SharePoint cannot be opened and what to do instead",
    /Rebuild requested by Crystal Nasio/.test(w) && /cannot open yet/.test(w) && /Microsoft 365 connector/.test(w) &&
    /Download a copy of the file from SharePoint/.test(w) && /Change what you asked/.test(w) &&
    !/Copy the request starts it/.test(w), w);
  check("(20) the advice never sends a file to SharePoint for a session to read",
    !/Put it in SharePoint and paste/.test(SRC) && !/put it in SharePoint and paste/.test(SRC));
});

// ── (21) Finish remediation from the card (S554; Sam, 2026-11-02) ─────────
// Three of the team's remediations sat at Not filed and In remediation with "no intuitive
// way" to complete them: the Library keeps the record, never the file, and the card offered
// only Revise and remediate, which asks a session to rebuild. A record left In remediation
// now offers Finish remediation, a chooser that opens the report bound to that record, and
// its download marks that record Remediated (never a second record).
block("(21)", function () {
  const writes = [];
  const STUCK = { id: "stuck1", slug: "sample-resume", title: "Sample Resume", kind: "document", made_on: "2026-10-30", status: "draft",
    seen_by: "team", home: "not_filed", url: null, file_name: "Sample Resume.pdf", remediation: "in_remediation", versions: [] };
  const DONE = Object.assign({}, STUCK, { id: "done1", slug: "done-deck", title: "Done deck", file_name: "Done_Remediated.pptx", remediation: "remediated" });
  const m = loadModule({ phrase: "p", author: "Sam", fetch: function (url, init) {
    if (init && init.method && init.method !== "GET") {
      writes.push({ url: url, method: init.method, body: JSON.parse(init.body || "{}") });
      return response(201, [{}]);
    }
    return response(200, [STUCK, DONE]);
  } });
  const doc = m.w.document;
  return Promise.resolve(m.M.activate()).then(settle).then(function () {
    const card = doc.getElementById("lib-t-stuck1").closest("article");
    const lab = card.querySelector("label.lib-resume"), input = card.querySelector("input[data-resume=stuck1]");
    check("(21) ⭐ a record left In remediation offers Finish remediation as its first action, a file chooser for the kinds remediation reads",
      !!lab && lab.classList.contains("primary") && /^Finish remediation/.test(lab.textContent) && lab.getAttribute("for") === input.id &&
      input.type === "file" && /\.pdf/.test(input.accept) && /\.pptx/.test(input.accept) && !card.querySelector("[data-revise]"), card.querySelector(".lib-acts").innerHTML.slice(0, 400));
    check("(21) its card says the Library keeps the record, not the file, and names the file to choose",
      /In remediation from Sample Resume\.pdf\. The Library keeps the record, not the file: press Finish remediation and choose the file again\./.test(card.textContent), card.textContent.slice(0, 400));
    const done = doc.getElementById("lib-t-done1").closest("article");
    check("(21) a remediated record not yet filed makes File it its first action, and says what to do",
      done.querySelector("[data-file=done1]").classList.contains("lead") && /Put the remediated file in the CPLLibrary folder, then press File it/.test(done.textContent) && !!done.querySelector("[data-revise]"));
    m.w.JSZip = require("../jszip.min.js");
    m.w.CPL_REMEDIATE = require("../library_remediate.js");
    const pdf = makePdf({ creator: "Microsoft Word", title: "" });
    Object.defineProperty(input, "files", { value: [{ name: "Sample Resume.pdf", arrayBuffer: function () { return Promise.resolve(pdf); } }] });
    input.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    const shown = function (n) { return doc.querySelector(".lib-rem [data-remgo]") || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return shown(n - 1); }); };
    return shown(200);
  }).then(function () {
    const rem = doc.querySelector(".lib-rem");
    check("(21) the chosen file opens the report, bound to its record, and writes no new record",
      !!rem && /Sample Resume\.pdf/.test(rem.textContent) && m.M._state.rem.recordId === "stuck1" && !writes.some(function (w) { return w.method === "POST"; }), JSON.stringify(writes));
    let downloaded = null;
    m.w.URL.createObjectURL = function () { return "blob:x"; };
    m.w.URL.revokeObjectURL = function () {};
    m.w.HTMLAnchorElement.prototype.click = function () { downloaded = this.download; };
    click(m.w, rem.querySelector("[data-remgo]"));
    const until = function (n) { return (downloaded && writes.some(function (w) { return w.method === "PATCH"; })) || n <= 0 ? Promise.resolve() : new Promise(function (r) { setTimeout(r, 10); }).then(function () { return until(n - 1); }); };
    return until(200).then(function () { return downloaded; });
  }).then(function (downloaded) {
    const patch = writes.filter(function (w) { return w.method === "PATCH"; }).pop();
    check("(21) ⭐ its download marks that same record Remediated and opens its form for the link",
      downloaded === "Sample Resume_Remediated.pdf" && !!patch && /id=eq\.stuck1/.test(patch.url) && patch.body.remediation === "remediated" &&
      m.M._state.formFor === "stuck1" && !!doc.getElementById("lib-addform"), String(downloaded) + " " + JSON.stringify(patch));
    m.w.close();
  });
});
