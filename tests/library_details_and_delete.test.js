// The Details form after the cleanup (Sam's marks, 2026-12-13: "clean up the interface without me detailing nearly
// 100 changes") and Delete (Sam, 2026-12-13: "i need a way to delete a document from the list"; "delete should wipe it
// (the same version) from the public library as well").
//
// Guards: labels sit above their fields in one grid; Made for follows Seen by; the For box names what it holds; the
// keyword box comes before the piece's keywords, with no "No keywords yet" line and eight picks in sight; KB note shows
// only once Knowledge is yes; the record lists only what is recorded; Delete asks first and, for a listed piece, takes
// it off the Public Library through cpl_library_set_public() before retired_at takes it off the list.
//
// Run from repo root: `npm test` (or `node tests/library_details_and_delete.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const STORY = fs.readFileSync("library/my-cpl-story/index.html", "utf8");
const P = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const MANY = ["veterans", "apprenticeship", "nursing", "fire", "police", "welding", "ESL", "IET", "CDCP", "credit", "portfolio", "exam", "industry", "military"];

const ROWS = [
  { id: "a1", slug: "listed-flyer", title: "A listed flyer", kind: "visual", project: "ELL IET CPL", made_on: "2026-10-23", status: "approved",
    seen_by: "public", home: "web", url: P + "listed-flyer/", public_listed: true, public_topics: MANY, sources: [], versions: [],
    updated_at: "2026-11-05T10:00:00Z" },
  { id: "a2", slug: "team-memo", title: "Team memo", kind: "document", made_on: "2026-10-19", status: "draft", seen_by: "team",
    home: "web", url: "https://claude.ai/artifact/memo", public_topics: ["CPL"], sources: [], versions: [], updated_at: "2026-11-04T09:00:00Z" },
  // Updated "2026-9-30" sorts after "2026-11-..." as text; as a date it is the oldest.
  { id: "a3", slug: "old-deck", title: "Old deck", kind: "deck", made_on: "2026-09-01", status: "presented", seen_by: "team",
    home: "web", url: "https://claude.ai/artifact/deck", sources: [], versions: [], updated_at: "2026-09-30T10:00:00Z" }
];

function response(status, body, text) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(text != null ? text : JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0))).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }

function load() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><section id="tab-library"><div id="library-root"></div></section></body></html>',
    { url: "https://example.org/#library", runScripts: "dangerously" });
  const w = dom.window, writes = [];
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.matchMedia = function () { return { matches: false, addListener: function () {}, addEventListener: function () {} }; };
  w.fetch = function (url, init) {
    url = String(url);
    if (init && init.method && init.method !== "GET") { writes.push({ url: url, method: init.method, body: JSON.parse(init.body || "{}") }); return response(200, [{}]); }
    if (/my-cpl-story\/index\.html/.test(url)) return response(200, null, STORY);
    if (/cpl_library_drafts|cpl_library_versions|cpl_library_checks/.test(url)) return response(200, []);
    return response(200, ROWS);
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w: w, doc: w.document, writes: writes, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}

(async function () {
  const m = load();
  const doc = m.doc;
  await m.M.activate(); await settle();
  const open = async function (id) { click(m.w, doc.querySelector('#lib-list [data-baropen="' + id + '"]')); await settle(); };

  await open("a2");
  const dets = doc.querySelector("form.lib-detform dl.lib-dets");
  check("the form is one grid of fields", !!dets && /auto-fill/.test(SRC.slice(SRC.indexOf('" .lib-details dl.lib-dets{'), SRC.indexOf('" .lib-details dl.lib-dets{') + 200)));
  check("labels sit above their fields, never beside them", SRC.indexOf('" .lib-detrow{display:grid;grid-template-columns:minmax(0,1fr);') >= 0);
  const order = Array.prototype.map.call(dets.querySelectorAll("label[for],dt label"), function (l) { return l.getAttribute("for"); });
  check("Made for follows Seen by, before Made by", order.indexOf("le-forkind") === order.indexOf("le-seen") + 1 && order.indexOf("le-forkind") < order.indexOf("le-madeby"), order.join(","));
  const kind = doc.getElementById("le-forkind"); kind.value = "other"; kind.dispatchEvent(new m.w.Event("change", { bubbles: true })); await settle();
  check("Other asks for its Category and a Name, not a bare For", doc.querySelector('label[for="le-forcat"]').textContent === "Category" && doc.querySelector('label[for="le-forname"]').textContent === "Name");
  const kwBox = doc.getElementById("le-kwadd"), kwList = doc.getElementById("le-kw");
  check("the keyword box comes before the piece's keywords", !!(kwBox.compareDocumentPosition(kwList) & m.w.Node.DOCUMENT_POSITION_FOLLOWING));
  check("no 'No keywords yet' line in the form", !/No keywords yet/.test(doc.querySelector("form.lib-detform dl").textContent.replace(kwBox.placeholder, "")));
  // The KB choice left the Details form (Sam, 2026-12-13, the Team Library mock).
  check("the Details form has no Knowledge Base choice", !doc.getElementById("le-knowledge") && !doc.getElementById("le-kbnote"));
  {
    // Saving a change from the form leaves the record's Knowledge Base fields as they are (no knowledge, no kb_note sent).
    doc.getElementById("le-forcat").value = "Union";  // Other, picked above, asks for its category
    const mb = doc.getElementById("le-madeby"); mb.value = "Ashley"; mb.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    doc.querySelector("form.lib-detform").dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true })); await settle();
    const p = m.writes.filter((x) => x.method === "PATCH")[0];
    check("and a save from it sends no Knowledge Base fields, so the record keeps them", !!p && p.body.made_by === "Ashley" && !("knowledge" in p.body) && !("kb_note" in p.body),
      JSON.stringify(m.writes).slice(0, 300) + " " + ((doc.querySelector(".lib-msg") || {}).textContent || ""));
    m.writes.length = 0;
  }
  // Mock 2 note 11 (Sam's answer, 2026-12-15): no section label; a thin line sets the record apart.
  const rec = doc.querySelector(".lib-recgrp");
  const recText = doc.querySelector(".lib-details").textContent;
  check("the record sits in its own group with no heading, and an empty fact is one line", !!rec && !doc.querySelector(".lib-dethead") && !/The record/.test(recText) && /Not recorded yet/.test(rec.textContent) && !/ApprovedNone recorded/.test(recText), rec ? rec.textContent.slice(0, 300) : "no group");

  // Delete, a team-only piece: one PATCH, no unlisting.
  click(m.w, doc.querySelector('.lib-detacts [data-retire="a2"]')); await settle();
  check("Delete asks first and writes nothing yet", /Delete this piece\?/.test(m.root.textContent) && m.writes.length === 0);
  check("a team-only piece's ask says nothing of a public page", !/public page/.test(m.root.textContent));
  click(m.w, doc.querySelector('[data-retireyes="a2"]')); await settle();
  check("a team-only piece: one PATCH that sets retired_at", m.writes.length === 1 && m.writes[0].method === "PATCH" && !!m.writes[0].body.retired_at, JSON.stringify(m.writes).slice(0, 200));

  // Delete, a listed piece: off the Public Library first, then off the list.
  m.writes.length = 0;
  await open("a1");
  click(m.w, doc.querySelector('.lib-detacts [data-retire="a1"]')); await settle();
  check("the ask names the Public Library for a listed piece", /leaves the list and the Public Library/.test(m.root.textContent));
  check("the ask says a restore does not bring the public page back", /Restoring it does not bring its public page back/.test(m.root.textContent));
  click(m.w, doc.querySelector('[data-retireyes="a1"]')); await settle(); await settle();
  check("a listed piece comes off the Public Library first, then off the list",
    m.writes.length === 2 && /rpc\/cpl_library_set_public/.test(m.writes[0].url) && m.writes[0].body.p_listed === false && m.writes[0].body.p_slug === "listed-flyer" &&
    m.writes[1].method === "PATCH" && !!m.writes[1].body.retired_at, JSON.stringify(m.writes).slice(0, 300));

  let pass = 0;
  for (const [name, ok, why] of results) {
    console.log((ok ? "  ok  " : "  FAIL  ") + name + (ok || why == null ? "" : "  -- " + why));
    if (ok) pass++;
  }
  console.log("\nlibrary_details_and_delete.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch(function (e) { console.error(e); process.exit(1); });
