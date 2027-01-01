// Replace with a new version, the real step (Library part B; S782). docs/reference/library_mock/library-mock-spec.md,
// "Replace a document (engineering)", item 8 names what this guards:
//   - a replace on a row shaped like CPL Funding in Motion (kind film, a commit-pinned MP4, four versions) goes through
//     cpl_library_replace_version() with the link the card opened as p_expected_url, keeps kind film for a built page,
//     and names the person;
//   - Now and New side by side: an MP4 in a player and a page in a frame, the detected kind, the commit-pinned warning;
//   - a stale expected_url is refused, and the panel says "Someone changed this a moment ago; reload.";
//   - Restore is a recorded replace through cpl_library_restore_version(), from the Version history (Current first);
//   - a listed piece says it comes off the Public Library and names its button for that, and is unlisted after;
//   - Edit's Link to the file is read-only once there is a link, and Save sends no url;
//   - the reviewer sign-in names the person; otherwise a typed name, asked once per browser;
//   - no anon key or secret in the page text, and no wording only in library.js (kb/reference/library_replace_config.json).
// The old "Details offers no File a new version" check (tests/library.test.js (19)) now expects this action.
//
// Run from repo root: `npm test` (or `node tests/library_replace.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const CFG = JSON.parse(fs.readFileSync("kb/reference/library_replace_config.json", "utf8"));
const MIG = fs.readFileSync("kb/migrations/2026-12-08_library_replace_version.sql", "utf8");
const GOV = JSON.parse(fs.readFileSync("kb/governance_surface_map.json", "utf8"));
const ANON = require("../cpl_api.js").key;

const FIM = "8b406c1c-5834-4018-ab10-b7b54e363bf0";
const PINNED = "https://github.com/CPL-Initiative/cpl-project-tracker/blob/0123456789abcdef0123456789abcdef01234567/prototype/funding_video/funding_in_motion_v13.mp4?raw=true";
const N2 = "https://cpl-initiative.github.io/cpl-project-tracker/prototype/funding_video/funding_in_motion_n2.html?full=1";
const P = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const BASE = { occasion: "Summit", seen_by: "team", sources: [], template: false, division: "cobi", publish_target: null, public_listed: false };
function rows0() {
  return [
    Object.assign({}, BASE, { id: FIM, slug: "cpl-funding-in-motion", title: "CPL Funding in Motion", kind: "film", status: "approved",
      home: "public_repo", url: PINNED, version: "v13", made_on: "2026-12-01", extent: "1:41", file_type: "mp4",
      file_name: "funding_in_motion_v13.mp4", updated_at: "2026-12-05T10:00:00Z",
      versions: [
        { label: "v10", date: "2026-11-20", size: "1:30", status: "Draft", url: "https://github.com/x/y/v10.mp4" },
        { label: "v11", date: "2026-11-24", size: "1:35", status: "Draft", url: "https://github.com/x/y/v11.mp4" },
        { label: "v12", date: "2026-11-28", size: "1:38", status: "Draft", url: "https://github.com/x/y/v12.mp4" },
        { label: "v13", date: "2026-12-01", size: "1:41", status: "Current: the music cut", url: PINNED }] }),
    Object.assign({}, BASE, { id: "lp", slug: "a-flyer", title: "A listed flyer", kind: "visual", status: "approved", home: "web",
      url: P + "flyer/", version: "2", public_listed: true, seen_by: "public", public_summary: "A flyer.", made_on: "2026-11-02",
      updated_at: "2026-11-04T10:00:00Z", versions: [] }),
    Object.assign({}, BASE, { id: "nf", slug: "not-filed", title: "Not filed yet", kind: "document", status: "draft", home: "not_filed",
      url: null, made_on: "2026-11-01", updated_at: "2026-11-01T10:00:00Z", versions: [] })
  ];
}

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0))).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }
function type(w, el, v) { el.value = v; el.dispatchEvent(new w.Event("input", { bubbles: true })); }

// A server that does what the migration does, enough to read the request back: refuses a stale expected link, snapshots
// the current state, sets the new link, and unlists a listed piece whose link changed.
function load(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/#library", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, calls = [], rows = rows0();
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  w.localStorage.setItem("cpl_team_pass", "p");
  if (opts.author !== false) w.localStorage.setItem("cpl_library_author", "Sam");
  if (opts.reviewer) w.CPL_REVIEWER_SIGNIN = { getSession: function () { return { access_token: "tok", user: { email: opts.reviewer } }; } };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.fetch = function (url, init) {
    url = String(url);
    const body = init && init.body ? JSON.parse(init.body) : null;
    calls.push({ url: url, method: (init && init.method) || "GET", body: body, headers: (init && init.headers) || {} });
    const row = body && rows.filter(function (r) { return r.id === body.p_id; })[0];
    if (/rpc\/cpl_library_replace_version$/.test(url)) {
      if (!row || row.url !== body.p_expected_url) return response(400, { code: "P0001", message: "Someone changed this a moment ago; reload." });
      row.versions = row.versions.concat([{ label: row.version, url: row.url, replaced_by: body.p_by, replaced_at: "2026-12-08T15:00:00Z", note: body.p_note, new_label: body.p_label }]);
      row.url = body.p_url; row.version = body.p_label; if (body.p_kind) row.kind = body.p_kind;
      if (row.public_listed) { row.public_listed = false; row.publish_target = "public"; }
      return response(200, row);
    }
    if (/rpc\/cpl_library_restore_version$/.test(url)) {
      if (!row || row.url !== body.p_expected_url) return response(400, { code: "P0001", message: "Someone changed this a moment ago; reload." });
      const e = row.versions[body.p_index];
      if (!e) return response(400, { message: "No earlier version with a link at that place in the history." });
      row.versions = row.versions.concat([{ label: row.version, url: row.url, replaced_by: body.p_by, replaced_at: "2026-12-08T15:05:00Z", note: "Restored " + e.label, new_label: e.label }]);
      row.url = e.url;
      return response(200, row);
    }
    if (init && init.method && init.method !== "GET") return response(200, [{}]);
    if (/library_replace_config\.json/.test(url)) return response(200, CFG);
    if (/cpl_library_checks|cpl_library_drafts|cpl_library_division_settings|\/rpc\//.test(url)) return response(200, []);
    return response(200, JSON.parse(JSON.stringify(rows)));
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w: w, doc: w.document, calls: calls, rows: rows, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}
const rpcCalls = (m, name) => m.calls.filter((c) => new RegExp("rpc/" + name + "$").test(c.url));
const rowOf = (m, t) => Array.prototype.filter.call(m.doc.querySelectorAll("#lib-list tbody tr"), (tr) => tr.textContent.indexOf(t) >= 0)[0];

(async function () {
  // ── The step's settings and the database functions, read from the committed files ──
  const keys = []; SRC.replace(/\bRW\("([a-z_]+)"/g, function (_, k) { keys.push(k); return _; });
  const missing = keys.filter((k) => !(k in CFG.words));
  check("every word the step shows is in kb/reference/library_replace_config.json", keys.length > 30 && !missing.length, missing.join(","));
  check("no wording only in library.js: the step's sentences live in the config, not the code",
    ["sentence", "listed_sentence", "button", "button_listed", "stale", "edit_link_note", "intro"].every((k) => SRC.indexOf(CFG.words[k]) < 0));
  check("the config holds the allowed hosts, the preview rules and the commit-pinned warning",
    CFG.allowed_hosts.indexOf("cpl-initiative.github.io") >= 0 && CFG.preview.video.indexOf("mp4") >= 0 && CFG.preview.page.indexOf("html") >= 0 &&
    CFG.warnings.pinned_blob.patterns.some((re) => new RegExp(re).test(PINNED)) && !CFG.warnings.pinned_blob.patterns.some((re) => new RegExp(re).test(N2)));
  check("the stale words are the database's own", CFG.words.stale === "Someone changed this a moment ago; reload." && MIG.indexOf("'" + CFG.words.stale + "'") >= 0);
  check("both functions are closed to PUBLIC, anon and authenticated, then granted to the roles the gate serves",
    /revoke execute on function public\.cpl_library_replace_version\([^)]*\) from public, anon, authenticated;/.test(MIG) &&
    /grant execute on function public\.cpl_library_replace_version\([^)]*\) to anon, authenticated, service_role;/.test(MIG) &&
    /revoke execute on function public\.cpl_library_restore_version\([^)]*\) from public, anon, authenticated;/.test(MIG) &&
    /grant execute on function public\.cpl_library_restore_version\([^)]*\) to anon, authenticated, service_role;/.test(MIG));
  check("the gate is the Library's: team_pass_ok() or is_allowed_reviewer()", (MIG.match(/public\.team_pass_ok\(\) or public\.is_allowed_reviewer\(\)/g) || []).length >= 2);
  check("Rule 10 a3: the governance map judges both functions", !!GOV.dismissed["rpc:cpl_library_replace_version"] && !!GOV.dismissed["rpc:cpl_library_restore_version"]);

  // ── Funding in Motion's shape: the row, the panel, Now and New ──
  const m = load();
  await m.M.activate(); await settle();
  check("⭐ spec item 6: a tracker github.io page reads as the public tracker repo, as the database reads it",
    m.M._homeForUrl(N2) === "public_repo" && m.M._homeForUrl("https://example.org/x.html") === "web" &&
    /cpl-initiative\\\.github\\\.io\/cpl-project-tracker\/' then 'public_repo'/.test(MIG));
  const doc = m.doc;
  const fimRow = rowOf(m, "CPL Funding in Motion");
  check("⭐ the row offers Replace with a new version", !!fimRow && !!fimRow.querySelector('[data-barrep="' + FIM + '"]'));
  check("a piece with no link offers none (it is filed with File it)", !rowOf(m, "Not filed yet").querySelector('[data-barrep="nf"]'));
  click(m.w, fimRow.querySelector('[data-barrep="' + FIM + '"]'));
  let form = doc.querySelector('#lib-bar form[data-repform="' + FIM + '"]');
  check("⭐ it opens the replace panel for the piece clicked, in the bottom bar", !!form && doc.getElementById("lib-bar-t").textContent.indexOf("CPL Funding in Motion") >= 0);
  check("the panel says the card opens the new version, the current one moves to Version history, nothing is deleted",
    !!form && form.querySelector("#lr-say").textContent === CFG.words.sentence && /nothing is deleted/.test(CFG.words.sentence));
  check("Name this version is prefilled with the next one", doc.getElementById("lr-label").value === "v14" && /Name this version/.test(form.querySelector('label[for="lr-label"]').textContent));
  check("What changed is optional", !doc.getElementById("lr-note").required && /optional/.test(form.querySelector('label[for="lr-note"]').textContent));
  const now = form.querySelector('[data-rcol="now"]');
  check("⭐ Now shows the pinned MP4 in a player, with its kind, Video", now.getAttribute("data-preview") === "video" && !!now.querySelector("video.lib-rdoc[controls]") &&
    now.querySelector("video").getAttribute("src") === PINNED && /Detected kind: Video/.test(now.textContent));
  check("with no link yet, Replace is off and nothing is written", doc.getElementById("lr-go").disabled && !rpcCalls(m, "cpl_library_replace_version").length);

  type(m.w, doc.getElementById("lr-url"), N2);
  let nw = form.querySelector('[data-rcol="new"]');
  check("⭐ New shows the n2 page in a frame, and its kind stays Video", nw.getAttribute("data-preview") === "page" && !!nw.querySelector("iframe.lib-rdoc[sandbox]") &&
    nw.querySelector("iframe").getAttribute("src") === N2 && nw.textContent.indexOf(CFG.words.kind_page.replace("{kind}", "Video")) >= 0);
  check("the link is fine, so Replace is on and no warning shows", !doc.getElementById("lr-go").disabled && doc.getElementById("lr-warn").textContent === "");
  type(m.w, doc.getElementById("lr-url"), "https://raw.githubusercontent.com/CPL-Initiative/cpl-project-tracker/0123456789abcdef0123456789abcdef01234567/x/cut.mp4");
  nw = form.querySelector('[data-rcol="new"]');
  check("⭐ an MP4 previews in a player, reads as Video, and a commit-pinned link carries the frozen warning",
    nw.getAttribute("data-preview") === "video" && /Detected kind: Video/.test(nw.textContent) &&
    doc.getElementById("lr-warn").textContent.indexOf(CFG.warnings.pinned_blob.text) >= 0 && !doc.getElementById("lr-go").disabled);
  type(m.w, doc.getElementById("lr-url"), "https://example.com/elsewhere.html");
  check("a host off the list is named, and Replace stays off", /The Library takes addresses from/.test(doc.getElementById("lr-warn").textContent) && doc.getElementById("lr-go").disabled);
  type(m.w, doc.getElementById("lr-url"), "https://studentrcc.sharepoint.com/sites/x/memo.docx");
  nw = form.querySelector('[data-rcol="new"]');
  check("a file the browser cannot show says Open to check, and reads its kind from the file", nw.getAttribute("data-preview") === "open" &&
    /Open to check/.test(nw.textContent) && /Detected kind: Document/.test(nw.textContent));
  type(m.w, doc.getElementById("lr-url"), N2);
  type(m.w, doc.getElementById("lr-note"), "The n2 page, with captions");
  form.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
  await settle();
  const sent = rpcCalls(m, "cpl_library_replace_version")[0];
  check("⭐ the replace goes through cpl_library_replace_version with the link the card opened as expected_url",
    !!sent && sent.method === "POST" && sent.body.p_id === FIM && sent.body.p_expected_url === PINNED && sent.body.p_url === N2 &&
    sent.body.p_label === "v14" && sent.body.p_note === "The n2 page, with captions" && sent.body.p_by === "Sam", JSON.stringify(sent && sent.body));
  check("⭐ a built page sends no new kind, so the record stays film (the spec's item 9)", !!sent && sent.body.p_kind === null);
  check("it sends the team phrase, never a PATCH of the url", !!sent && sent.headers["x-team-pass"] === "p" &&
    !m.calls.some((c) => c.method === "PATCH" && c.body && "url" in c.body));
  check("after it, the bar says it was replaced and the card opens the new version",
    doc.getElementById("lib-bar").textContent.indexOf(CFG.words.saved) >= 0 && !doc.querySelector("#lib-bar form[data-repform]") &&
    m.M._state.rows.filter((r) => r.id === FIM)[0].url === N2);

  // ── Version history: Current first, then each earlier version with Open and Restore ──
  const hist = doc.querySelector("#lib-bar table.lib-history");
  const hrows = hist ? Array.prototype.slice.call(hist.querySelectorAll("tbody tr")) : [];
  const heads = hist ? Array.prototype.map.call(hist.querySelectorAll("thead th"), (th) => th.textContent) : [];
  check("⭐ Version history is a real table: Version, Date, Who, What changed, Open, Restore",
    heads.join("|") === "Version|Date|Who|What changed|Open|Restore" && !!hist.closest('.lib-vwrap[role="region"][aria-label]'), heads.join("|"));
  check("⭐ Current first: the new version, who put it in place and what changed", hrows.length >= 1 && /v14 · Current/.test(hrows[0].querySelector("th").textContent) &&
    /Sam/.test(hrows[0].textContent) && /The n2 page, with captions/.test(hrows[0].textContent) && !hrows[0].querySelector("[data-restore]"));
  check("then the earlier versions, newest first, the v13 snapshot shown once", hrows.length === 5 && /^v13/.test(hrows[1].querySelector("th").textContent) &&
    /^v10/.test(hrows[4].querySelector("th").textContent), hrows.map((r) => r.querySelector("th").textContent).join(","));
  check("each earlier version has Open and Restore", hrows.slice(1).every((r) => !!r.querySelector("a[target=_blank]") && !!r.querySelector("button[data-restore]")));
  check("the old Current entry no longer marks a version current", m.M._currentVersion(m.M._state.rows.filter((r) => r.id === FIM)[0]) === null);
  const v11 = hrows.filter((r) => /^v11/.test(r.querySelector("th").textContent))[0];
  click(m.w, v11.querySelector("button[data-restore]"));
  await settle();
  const rs = rpcCalls(m, "cpl_library_restore_version")[0];
  check("⭐ Restore is a recorded replace through cpl_library_restore_version, at the entry's place, guarded by the link the card opened", !!rs && rs.body.p_id === FIM && rs.body.p_index === 1 && rs.body.p_by === "Sam" && rs.body.p_expected_url === N2,
    JSON.stringify(rs && rs.body));
  check("and says it is Current again", doc.getElementById("lib-bar").textContent.indexOf(CFG.words.restored.replace("{label}", "v11")) >= 0);

  // ── A stale expected link is refused ──
  click(m.w, doc.querySelector('#lib-bar [data-barrep="' + FIM + '"]'));
  m.rows[0].url = "https://cpl-initiative.github.io/cpl-project-tracker/someone-else.html";
  form = doc.querySelector('#lib-bar form[data-repform="' + FIM + '"]');
  type(m.w, doc.getElementById("lr-url"), N2);
  form.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
  await settle();
  const err = doc.getElementById("lr-err");
  check("⭐ a stale expected_url is refused, and the panel says Someone changed this a moment ago; reload.", !!err && err.textContent === CFG.words.stale &&
    !!doc.querySelector('#lib-bar form[data-repform="' + FIM + '"]'));

  // ── A listed piece ──
  click(m.w, doc.querySelector('[data-barclose="' + FIM + '"]'));
  click(m.w, rowOf(m, "A listed flyer").querySelector('[data-barrep="lp"]'));
  form = doc.querySelector('#lib-bar form[data-repform="lp"]');
  check("⭐ a listed piece says it comes off the Public Library until the new version passes, and names its button for that",
    !!form && doc.getElementById("lr-listed").textContent === CFG.words.listed_sentence && doc.getElementById("lr-go").textContent === CFG.words.button_listed);
  type(m.w, doc.getElementById("lr-url"), P + "flyer-3/");
  form.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
  await settle();
  const lpNow = m.M._state.rows.filter((r) => r.id === "lp")[0];
  check("after the replace it is off the Public Library, waiting to be listed again", !!lpNow && lpNow.public_listed === false && lpNow.publish_target === "public" &&
    rowOf(m, "A listed flyer").querySelector("td .lib-pubtag").textContent === "Team only");

  // ── Edit: Link to the file is read-only ──
  // The one Details section holds the record's fields in place (the Team Library mock, 2026-12-11).
  if (!doc.querySelector('form[data-editform="lp"]')) click(m.w, rowOf(m, "A listed flyer").querySelector('[data-baropen="lp"]'));
  const lu = doc.getElementById("le-url");
  check("⭐ Edit's Link to the file is read-only, with the words that send a person to Replace",
    !!lu && lu.readOnly && doc.getElementById("le-url-h").textContent === CFG.words.edit_link_note);
  const ef = doc.querySelector('form[data-editform="lp"]');
  const st0 = doc.getElementById("le-status"); st0.value = st0.value === "draft" ? "approved" : "draft"; st0.dispatchEvent(new m.w.Event("change", { bubbles: true }));
  ef.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
  await settle();
  const patch = m.calls.filter((c) => c.method === "PATCH" && /id=eq\.lp/.test(c.url)).pop();
  check("and Save sends no url or home", !!patch && !("url" in patch.body) && !("home" in patch.body), JSON.stringify(patch && patch.body));
  const m3 = load();
  await m3.M.activate(); await settle();
  click(m3.w, rowOf(m3, "Not filed yet").querySelector('[data-baropen="nf"]'));
  check("a record with no link yet keeps the field open, so it can be filed", !!m3.doc.getElementById("le-url") && !m3.doc.getElementById("le-url").readOnly);

  // ── Who: the reviewer sign-in, else a typed name asked once ──
  const r1 = load({ reviewer: "reviewer@example.org", author: false });
  await r1.M.activate(); await settle();
  click(r1.w, rowOf(r1, "CPL Funding in Motion").querySelector('[data-barrep="' + FIM + '"]'));
  check("with a reviewer sign-in the panel asks no name", !r1.doc.getElementById("lr-by"));
  type(r1.w, r1.doc.getElementById("lr-url"), N2);
  r1.doc.querySelector("form[data-repform]").dispatchEvent(new r1.w.Event("submit", { bubbles: true, cancelable: true }));
  await settle();
  const rsent = rpcCalls(r1, "cpl_library_replace_version")[0];
  check("⭐ and the history names the signed-in reviewer, sent with the sign-in", !!rsent && rsent.body.p_by === "reviewer@example.org" &&
    rsent.headers.Authorization === "Bearer tok", JSON.stringify(rsent && rsent.body));
  const t1 = load({ author: false });
  await t1.M.activate(); await settle();
  click(t1.w, rowOf(t1, "CPL Funding in Motion").querySelector('[data-barrep="' + FIM + '"]'));
  check("with no sign-in and no name yet, the panel asks Your name", !!t1.doc.getElementById("lr-by") && /Your name/.test(t1.doc.querySelector('label[for="lr-by"]').textContent));
  type(t1.w, t1.doc.getElementById("lr-url"), N2);
  check("and Replace stays off until a name is typed", t1.doc.getElementById("lr-go").disabled);
  type(t1.w, t1.doc.getElementById("lr-by"), "Ashley");
  t1.doc.querySelector("form[data-repform]").dispatchEvent(new t1.w.Event("submit", { bubbles: true, cancelable: true }));
  await settle();
  check("the typed name goes with it and is kept for this browser", (rpcCalls(t1, "cpl_library_replace_version")[0] || { body: {} }).body.p_by === "Ashley" &&
    t1.w.localStorage.getItem("cpl_library_author") === "Ashley");
  click(t1.w, t1.doc.querySelector('#lib-bar [data-barrep="' + FIM + '"]'));
  check("so the next time it asks no name", !t1.doc.getElementById("lr-by"));

  // ── No key or secret in the page ──
  const text = [m, r1, t1].map((x) => x.root.textContent).join(" ");
  check("⭐ no anon key or secret in the page text", !!ANON && text.indexOf(ANON) < 0 && !/eyJhbGci|service_role|x-team-pass|Bearer /.test(text));
  check("and none in the page's markup outside the scripts", [m, r1, t1].every((x) => x.root.innerHTML.indexOf(ANON) < 0 && !/eyJhbGci/.test(x.root.innerHTML)));

  let pass = 0;
  results.forEach(function (r) { if (r[1]) pass++; console.log((r[1] ? "  ok  " : "FAIL  ") + r[0] + (!r[1] && r[2] ? "\n        > " + r[2] : "")); });
  console.log("\nlibrary_replace.test.js: " + pass + "/" + results.length + " checks passed");
  process.exitCode = pass === results.length ? 0 : 1;
})().catch(function (e) { console.error(e); process.exitCode = 1; });
