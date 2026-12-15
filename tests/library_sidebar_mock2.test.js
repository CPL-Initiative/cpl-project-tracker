// The Team Library sidebar, mock 2 (Sam's answers of 2026-12-15 on notes 7, 8, 11 and 15; the mock's source is
// CPLBrain/decision-sheets/20261215_library_sidebar_mock_2.html). Each guard names the failure it catches:
//   4. the sidebar's top row: the title and its tag, then Copy link and Close (the word Copy link, not "Copy link to this
//      view"), and Close stays on a phone, where nothing else closes the sidebar;
//   5. the last step reads Published, never Public, and the line under it says where: the Team Library or the Public
//      Library (a team piece no longer reads Public);
//   6. Status says who is doing what: "Changes asked. COBI is making the new draft.", never "a session makes it", and
//      the list's next step for it reads Wait for the new draft;
//   7. each fact is one labeled line in a two-column list (Kind, Group, Made for, Last edited, Version), not a run-on
//      kicker or a "Kind: · Group:" line, and no fact label is set in capitals;
//   8. the filing line reads "Shared drive: No copy yet" with Save a copy to a shared drive, which opens what File it
//      opened; File it is gone from the sidebar, and no word shows where File it did not;
//   9. labels are sentence case: no text-transform:uppercase reaches a sidebar label, and More details is not
//      More Details;
//  10. the Public Library question, its answer and Change to No sit in one row whose value lays out on one line;
//  11. no section label (The record, Where it stands, About this piece, Who sees it, Help people find it); groups
//      split by a thin line;
//  12. only one line is called Status; the box that sets the record's status is labeled Record status;
//  13. Save and Cancel sit outside the scroller, in the sidebar's bottom row, hidden until a field changes, and Save
//      still submits the form;
//  15. the grip is in sight at rest (a mark drawn without :hover), and the arrows and Home still resize.
//
// Run: node tests/library_sidebar_mock2.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");

const M33 = "33333333-3333-3333-3333-333333333333", PUB = "11111111-1111-1111-1111-111111111111";
const TEAM = "44444444-4444-4444-4444-444444444444", REQ = "55555555-5555-5555-5555-555555555555";
function rows() {
  return [
    // Shaped like Module 3.3: a drafted piece, no page, changes asked, nothing on it the page can draft from.
    { id: M33, slug: "module-3-3", title: "Module 3.3 - Counseling Faculty", kind: "visual", status: "draft", url: null, home: "not_filed",
      public_listed: false, public_allowed: true, publish_target: null, seen_by: "team", project: "CPL Training Modules", for_kind: "colleges",
      version: "Draft 1", sources: [], versions: [], made_on: "2026-12-10", created_at: "2026-12-10T16:00:00Z", updated_at: "2026-12-15T13:13:45Z",
      regen: { requested_at: "2026-12-15T13:13:45Z", requested_by: "Sam", note: "add export as pdf or word button", based_on_draft: "d1", new_piece: true } },
    { id: PUB, slug: "fact-sheet", title: "CPL Fact Sheet", kind: "document", status: "approved",
      url: "https://cpl-initiative.github.io/cpl-project-tracker/library/fact-sheet/", home: "web", public_listed: true, public_allowed: true,
      publish_target: "public", version: 1, seen_by: "public", sources: [], versions: [], created_at: "2026-11-01T16:00:00Z", updated_at: "2026-11-01T16:00:00Z", made_on: "2026-11-01" },
    { id: TEAM, slug: "adult-ed", title: "Adult Education Starting Points", kind: "visual", status: "approved",
      url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adult-ed/", home: "web", public_listed: false, public_allowed: true,
      publish_target: "internal", version: 1, seen_by: "team", sources: [], versions: [], created_at: "2026-12-05T16:00:00Z", updated_at: "2026-12-05T16:00:00Z", made_on: "2026-12-05" },
    // Filed by hand elsewhere: no link yet, so the sidebar offers the filing words.
    { id: REQ, slug: "coord-guide", title: "Coordinator Guide", kind: "document", status: "draft", url: null, home: "not_filed",
      public_listed: false, public_allowed: true, publish_target: null, seen_by: "team", sources: [], versions: [],
      created_at: "2026-12-02T16:00:00Z", updated_at: "2026-12-02T16:00:00Z", made_on: "2026-12-02" }
  ];
}
function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }

function load() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/#library", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, writes = [];
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { viewAddress: function () {} };
  w.CPL_TABS = { current: function () { return "library"; } };
  const data = rows();
  w.fetch = function (url, init) {
    url = String(url);
    if (init && init.method && init.method !== "GET") { writes.push({ url: url, method: init.method, body: JSON.parse(init.body || "null") }); return response(200, [{}]); }
    if (/cpl_library_drafts/.test(url)) return response(200, []);
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|map_colleges|\/rpc\//.test(url)) return response(200, []);
    return response(200, data);
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, writes, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}
async function open(m, id) {
  const b = m.root.querySelector('#lib-list [data-baropen="' + id + '"]');
  click(m.w, b); await settle();
  return m.doc.getElementById("lib-bar");
}
const facts = (side) => Array.prototype.map.call(side.querySelectorAll("dl.lib-facts dt"), (d) => d.textContent.trim());
const factVal = (side, label) => {
  const dt = Array.prototype.filter.call(side.querySelectorAll("dl.lib-facts dt"), (d) => d.textContent.trim() === label)[0];
  return dt && dt.nextElementSibling ? dt.nextElementSibling : null;
};

(async () => {
  const m = load();
  await m.M.activate(); await settle();

  // ── Mock note 1 (coordinator's fix 4 on #4850): the sorted Last edited heading says newest first, not Sorted
  // descending; aria-sort and the screen-reader words are unchanged.
  const lastTh = Array.prototype.filter.call(m.root.querySelectorAll("#lib-list thead th"), (th) => /Last edited/.test(th.textContent))[0];
  check("1: ⭐ Last edited reads newest first under it, aria-sort still descending", !!lastTh && /newest first/.test(lastTh.textContent) &&
    !/Sorted descending/.test(lastTh.textContent) && lastTh.getAttribute("aria-sort") === "descending", lastTh && lastTh.textContent);
  click(m.w, lastTh.querySelector("button")); await settle();
  const lastTh2 = Array.prototype.filter.call(m.root.querySelectorAll("#lib-list thead th"), (th) => /Last edited/.test(th.textContent))[0];
  check("1: a second press reads oldest first", /oldest first/.test(lastTh2.textContent) && lastTh2.getAttribute("aria-sort") === "ascending", lastTh2.textContent);
  click(m.w, lastTh2.querySelector("button")); await settle();

  // ── 6. the list's next step for a piece COBI is redrafting ──
  const row = m.root.querySelector('#lib-list [data-titleopen="' + M33 + '"]').closest("tr");
  check("6: the list's next step reads Wait for the new draft", /Wait for the new draft/.test(row.textContent) && !/a session makes it/.test(row.textContent), row.textContent);

  const side = await open(m, M33);
  // ── Coordinator's fix 1 on #4850: the open row says Open (mock 2 line 169), and the hover words no longer place the
  // details under the list (they open beside it). The draft's own words, which do open under the list, stay.
  const tag = m.root.querySelector('#lib-list [data-titleopen="' + M33 + '"]').closest("tr").querySelector(".lib-seltag");
  check("2: ⭐ the open row's marker reads Open, not Open below", !!tag && tag.textContent === "Open");
  check("2: the hover words say Opens this piece's details, with no section under the list", /"data-baropen": "Opens this piece's details\.",/.test(SRC) &&
    /"data-barpiece": "Opens this piece's details\.",/.test(SRC) && !/details in a section under the list/.test(SRC) && /"data-draftopen": "Opens the newest draft in the section under the list/.test(SRC));
  check("the sidebar opens beside the list", !!side && side.classList.contains("lib-side"));
  const head = side.querySelector(".lib-bhead"), body = side.querySelector(".lib-bbody");

  // ── 4. the top row ──
  const acts = Array.prototype.map.call(head.querySelectorAll(".lib-bacts button"), (b) => b.textContent.replace(/\s+/g, " ").trim());
  check("4: ⭐ the top row holds the title with its Team only tag, then Copy link and Close", /Module 3\.3/.test(head.querySelector("#lib-bar-t").textContent) &&
    /Team only/.test(head.querySelector(".lib-pubtag").textContent) && acts[0] === "Copy link" && /^Close/.test(acts[acts.length - 1]), acts.join(" | "));
  check("4: the top row sits outside the scrolling body, so it stays in sight", !body.contains(head) && head.parentNode === body.parentNode);
  check("4: ⭐ on a phone the sidebar's Close is not hidden (no Back to list replaces it)",
    SRC.split("\n").some((ln) => /max-width:560px/.test(ln) && ln.indexOf('" .lib-side .lib-closeword{display:inline;}"') > 0));

  // ── 5. Published, and where ──
  const steps = Array.prototype.map.call(side.querySelectorAll("ol.lib-track > li"), (li) => li);
  check("5: ⭐ the last step reads Published, never Public", steps.length === 4 && /^Published/.test(steps[3].firstChild.textContent) &&
    !/^Public/.test(steps[3].textContent), steps.map((li) => li.textContent).join(" | "));
  check("5: before it is published, the line under Published says Team or Public Library",
    (steps[3].querySelector(".lib-stepwhere") || {}).textContent === "Team or Public Library");

  // ── 6. who is doing what ──
  const status = side.querySelector("dl.lib-status");
  check("6: ⭐ Status reads Changes asked. COBI is making the new draft.", !!status && /^Status:\s*Changes asked\. COBI is making the new draft\.$/.test(status.textContent.trim()),
    status && status.textContent);
  check("6: no rendered text in the sidebar names a session or an internal name", !/a session makes it|A session redrafts|\bSky\b|COBIx/.test(side.textContent));

  // ── 7. one fact a line ──
  const f = facts(side);
  check("7: ⭐ Kind, Group, Made for, Last edited, Version, each its own labeled line, in that order",
    ["Kind:", "Group:", "Made for:", "Last edited:", "Version:"].every((x, i, a) => f.indexOf(x) >= 0 && (i === 0 || f.indexOf(x) > f.indexOf(a[i - 1]))), f.join(" | "));
  check("7: the values read in words", (factVal(side, "Kind:") || {}).textContent === "Visual" && (factVal(side, "Group:") || {}).textContent === "CPL Training Modules" &&
    (factVal(side, "Last edited:") || {}).textContent === "15 December 2026" && (factVal(side, "Version:") || {}).textContent === "Draft 1");
  check("7: no run-on kicker and no Kind · Group line remain", !side.querySelector(".lib-kicker") && !side.querySelector(".lib-bmeta") && !side.querySelector(".lib-for"));
  check("7: ⭐ a label and its value share one typeface, size and color (one CSS rule sets both)",
    /\.lib-side dl\.lib-facts dt," \+ R \+ " \.lib-side dl\.lib-facts dd,/.test(SRC) && /\{font:inherit;font-size:\.95rem;font-weight:400;letter-spacing:0;text-transform:none;color:var\(--text-body\);padding:0;\}/.test(SRC));

  // ── 8. Shared drive ──
  const drive = factVal(side, "Shared drive:");
  check("8: ⭐ the line reads Shared drive: No copy yet", !!drive && /^No copy yet/.test(drive.textContent.trim()), drive && drive.textContent);
  check("8: File it is gone from the sidebar", !Array.prototype.some.call(side.querySelectorAll("button"), (b) => /^File it/.test(b.textContent.trim())));
  // Module 3.3 has no link and nothing the page drafts from, so File it showed on it before. Note 8: "Press the words":
  // the value itself is the control (coordinator's fix on #4850), named for what it does.
  const dbtn = drive.querySelector("button[data-file]");
  check("8: ⭐ the words No copy yet are the control where File it stood, and nothing else in the line", !!dbtn && dbtn.textContent === "No copy yet" &&
    drive.textContent.trim() === "No copy yet" && /^No copy yet\. Save a copy to a shared drive: Module 3\.3/.test(dbtn.getAttribute("aria-label") || ""), drive.textContent);
  check("8: on a phone the control keeps its 44px target without widening the gap above it",
    SRC.split("\n").some((ln) => /max-width:560px/.test(ln) && ln.indexOf('" .lib-side dl.lib-facts .lib-drivebtn{margin:-10px 0;}}"') > 0));

  // ── 9. sentence case ──
  check("9: ⭐ no sidebar label is set in capitals", !/\.lib-side[^"]*(dt|label)[^{]*\{[^}]*text-transform:uppercase/.test(SRC) &&
    /\.lib-side \.lib-detrow dt,[^{]*\{[^}]*text-transform:none/.test(SRC.replace(/" \+ R \+ "/g, "")));
  check("9: More details is in sentence case", !!side.querySelector("details.lib-moredet summary") && side.querySelector("details.lib-moredet summary").textContent === "More details");

  // ── 11. no section labels ──
  check("11: ⭐ no section label", !side.querySelector("h4.lib-dethead") && !/The record|Where it stands|About this piece|Who sees it|Help people find it/.test(side.textContent.replace(/aria-label/g, "")));
  check("11: a thin line separates the groups (the record, the form's groups)", !!side.querySelector(".lib-recgrp") && side.querySelectorAll(".lib-detrow.lib-grpstart").length === 2 &&
    /\.lib-side \.lib-grp,[^{]*\.lib-recgrp\{[^}]*border-top:1px solid var\(--border\)/.test(SRC.replace(/" \+ R \+ "/g, "")));

  // ── 12. Record status ──
  const st = m.doc.querySelector('label[for="le-status"]');
  check("12: ⭐ the box that sets the record's status is labeled Record status", !!st && st.textContent === "Record status:");
  check("12: only one line is called Status", (side.textContent.match(/(^|[^d] )Status:/g) || []).length + (side.textContent.match(/^Status:/g) || []).length <= 1 &&
    Array.prototype.filter.call(side.querySelectorAll("dt, label"), (n) => /^Status:?$/.test(n.textContent.trim())).length === 1);

  // ── 13. Save and Cancel ──
  const foot = m.doc.getElementById("le-dirty"), form = m.doc.querySelector("form.lib-detform");
  check("13: ⭐ Save and Cancel sit in the sidebar's bottom row, outside the scrolling body", !!foot && !body.contains(foot) && foot.parentNode === body.parentNode &&
    foot.previousElementSibling === body && foot.classList.contains("lib-sfoot"));
  check("13: they are hidden until a field changes", foot.hidden === true);
  // Ask Sierra's fixed button covers the window's bottom right corner; the row that stays in sight keeps its words
  // left of it while the button shows (S815: the note under Save read "Each change keeps the record as it wa").
  check("13: ⭐ Save, Cancel and their note keep left of Ask Sierra's button while it shows",
    /html\.sbar-chip-on #[\w-]+ \.lib-side \.lib-sfoot \.lib-bwords\{padding-right:150px;\}/.test(m.doc.head.innerHTML));
  const mb = m.doc.getElementById("le-madeby"); mb.value = "Ashley"; mb.dispatchEvent(new m.w.Event("input", { bubbles: true })); await settle();
  check("13: ⭐ a change shows them", m.doc.getElementById("le-dirty").hidden === false);
  const save = m.doc.getElementById("le-save");
  check("13: Save belongs to the form by its id", !!save && save.getAttribute("form") === form.id && save.form === form);
  form.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true })); await settle();
  const p = m.writes.filter((x) => x.method === "PATCH")[0];
  check("13: ⭐ and Save still writes the change, with who made it", !!p && p.body.made_by === "Ashley" && p.body.updated_by === "Sam", JSON.stringify(m.writes).slice(0, 300));

  // ── 15. the grip ──
  check("15: ⭐ the grip is drawn at rest, not only under the pointer", /\.lib-sgrip::before\{content:\\"\\";[^}]*background:var\(--text-muted\)/.test(SRC));
  const g = m.doc.querySelector("[data-sidegrip]");
  const kd = (k) => g.dispatchEvent(new m.w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  kd("ArrowLeft");
  const wide = m.root.style.getPropertyValue("--lib-side-w");
  kd("Home");
  check("15: the Left arrow widens it and Home returns it to its own width", !!wide && m.root.style.getPropertyValue("--lib-side-w") === "", wide);
  check("15: it stops at 320px, and where 360px of the list is left", /SIDE_MIN = 320/.test(SRC) && /VIEW_MIN = 360/.test(SRC));

  // ── 5 (published pieces) and 10 ──
  const m2 = load();
  await m2.M.activate(); await settle();
  let s2 = await open(m2, PUB);
  check("5: ⭐ a listed piece reads Published in the Public Library", /Publishedin the Public Library/.test(s2.querySelector('ol.lib-track [aria-current="step"]').textContent));
  const q = Array.prototype.filter.call(s2.querySelectorAll(".lib-detrow"), (r) => /Can it go in the Public Library\?/.test(r.querySelector("dt").textContent))[0];
  check("10: ⭐ the Public Library question, its answer and the word that changes it share one row", !!q && q.classList.contains("lib-oneline") &&
    /^Yes/.test(q.querySelector("dd").textContent) && !!q.querySelector("dd [data-lockask]") && /Change to No/.test(q.querySelector("dd [data-lockask]").textContent));
  check("8: a piece with a link reads plain No copy yet, no control (none showed File it before)", !!factVal(s2, "Shared drive:") &&
    !factVal(s2, "Shared drive:").querySelector("[data-file]") && factVal(s2, "Shared drive:").textContent.trim() === "No copy yet");
  check("10: that row's value lays out on one line", /\.lib-side \.lib-detrow\.lib-oneline > dd\{display:flex;flex-wrap:wrap/.test(SRC.replace(/" \+ R \+ "/g, "")));
  click(m2.w, s2.querySelector("[data-barclose]")); await settle();
  s2 = await open(m2, TEAM);
  check("5: ⭐ a team piece reads Published in the Team Library, never Public", /Publishedin the Team Library/.test(s2.querySelector('ol.lib-track [aria-current="step"]').textContent));
  click(m2.w, s2.querySelector("[data-barclose]")); await settle();

  // ── 8, a piece filed by hand ──
  s2 = await open(m2, REQ);
  const d2 = factVal(s2, "Shared drive:");
  const sv = d2 && d2.querySelector("[data-file]");
  check("8: ⭐ where File it showed, the underlined No copy yet is the control", !!sv && sv.tagName === "BUTTON" && sv.classList.contains("lib-word") && sv.textContent === "No copy yet");
  click(m2.w, sv); await settle();
  check("8: and it opens what File it opened (the form to file the copy's link)", !!m2.doc.getElementById("lib-addform") && /File it/.test(m2.doc.getElementById("lib-addform").textContent));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "  -- " + String(r[2]).slice(0, 300))));
  console.log("library_sidebar_mock2.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
