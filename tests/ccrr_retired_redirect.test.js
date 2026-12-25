// Wave 2 PR 9: old Common CR Reference hashes land on #commons/lists/crs through the router,
// and a queue address keeps its filter. Confirm and Edit stay side-effect-free.
// Run from repo root: node tests/ccrr_retired_redirect.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

function land(hash) {
  const html = `<!doctype html><html><body>
    <nav class="cpl-tabs">
      <button class="cpl-tab" data-tab="dashboard">Dashboard</button>
      <button class="cpl-tab" data-tab="commons">Commons</button>
    </nav>
    <div class="cpl-tab-pane" data-tab="dashboard"></div>
    <div class="cpl-tab-pane" data-tab="commons"></div>
  </body></html>`;
  const dom = new JSDOM(html, { url: "https://example.org/index.html" + hash, runScripts: "outside-only" });
  const w = dom.window;
  w.scrollTo = function () {};
  w.eval(fs.readFileSync("commons_addresses.js", "utf8"));   /* the table the router reads, loaded before it as in the HTML */
  w.eval(fs.readFileSync("tabs.js", "utf8"));
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}

["#cr-reference", "#cr-reference/list", "#cr-reference/progress", "#cr-reference/worklist"].forEach(function (h) {
  const w = land(h);
  check(h + " rewrites to #commons/lists/crs", w.location.hash === "#commons/lists/crs", w.location.hash);
});
[["#cr-reference/open", "#commons/lists/crs/open"], ["#cr-reference/names", "#commons/lists/crs/names"],
 ["#cr-reference/auto", "#commons/lists/crs/auto"], ["#cr-reference/flagged", "#commons/lists/crs/flagged"]].forEach(function (pair) {
  const w = land(pair[0]);
  check(pair[0] + " keeps its queue filter", w.location.hash === pair[1], w.location.hash);
});

check("neither HTML still carries the Common CR Reference tab", ["index.html", "CPL_Dashboard.html"].every(function (f) {
  const t = fs.readFileSync(f, "utf8");
  return t.indexOf('data-tab="cr-reference"') < 0 && t.indexOf("cr_reference.js") < 0;
}));
check("the two HTMLs stay identical (Rule 4)", fs.readFileSync("index.html", "utf8") === fs.readFileSync("CPL_Dashboard.html", "utf8"));
check("the retired modules are gone", !fs.existsSync("cr_reference.js") && !fs.existsSync("cr_progress.js"));

const LISTS = fs.readFileSync("commons_canonical_lists.js", "utf8");
const SAVE = fs.readFileSync("commons_save.js", "utf8");
function jsonRes(body, status) {
  const text = JSON.stringify(body);
  return { ok: (status || 200) < 300, status: status || 200, headers: { get: function () { return null; } },
    text: function () { return Promise.resolve(text); }, json: function () { return Promise.resolve(body); } };
}
const WORKLIST = { _stats: {}, groups: [
  { key: "open one", canonical: "3 hours in Open One", decision: null, wordings: 2, acts_automatically: false,
    screens_objecting: [], official_id: null, title_divergent: false, members: [{ rec: "3 hours in Open One", rows: 4 }, { rec: "3 units in Open One", rows: 1 }],
    recommended_subject: { subject: "ADMJ" }, secondary_subjects: [], rung_why: "no rule" },
  { key: "ruled", canonical: "3 hours in Ruled", decision: null, wordings: 2, acts_automatically: true,
    screens_objecting: ["level"], official_id: "AJ 110", title_divergent: true, members: [{ rec: "3 hours in Ruled", rows: 2 }, { rec: "4 hours in Ruled", rows: 1 }],
    recommended_subject: {}, secondary_subjects: [], rung_why: "a rung 1 rule" },
  { key: "solo", canonical: "3 hours in Solo", decision: "confirmed", wordings: 1, acts_automatically: false,
    screens_objecting: [], official_id: null, title_divergent: false, members: [{ rec: "3 hours in Solo", rows: 1 }],
    recommended_subject: {}, secondary_subjects: [], rung_why: "" }
] };

function mount(boot) {
  const dom = new JSDOM("<!doctype html><html><body><div id=\"root\"></div></body></html>",
    { url: "https://example.org/index.html#commons/lists/crs", runScripts: "dangerously" });
  const w = dom.window;
  const confirms = [];
  w.confirm = function (msg) { confirms.push(String(msg || "")); return false; };
  w.CPL_SESSION = {
    get: function () { return { access_token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0In0.signaturevalueextra-long-enough", email: "reviewer@example.edu" }; },
    isFresh: function () { return true; },
    ensureFresh: function () { return Promise.resolve(w.CPL_SESSION.get()); },
    authHeaders: function (extra) { const h = { apikey: "anon", Authorization: "Bearer t" }; Object.keys(extra || {}).forEach(function (k) { h[k] = extra[k]; }); return h; }
  };
  const writes = [];
  w.fetch = function (url, init) {
    const u = String(url), method = (init && init.method) || "GET";
    if (method !== "GET") { writes.push({ url: u, body: JSON.parse(init.body) }); return Promise.resolve(jsonRes(JSON.parse(init.body))); }
    if (/cr_reference_worklist\.json/.test(u)) return Promise.resolve(jsonRes(WORKLIST));
    if (/cr_reference_decisions/.test(u)) return Promise.resolve(jsonRes([]));
    if (/kb_curation/.test(u)) return Promise.resolve(jsonRes([]));
    return Promise.resolve(jsonRes([], 404));
  };
  [SAVE, LISTS].forEach(function (src) { const el = w.document.createElement("script"); el.textContent = src; w.document.body.appendChild(el); });
  return w.CPL_CANONICAL_LISTS.boot(w.document.getElementById("root"), boot).then(function () {
    return { w: w, d: w.document, writes: writes, confirms: confirms };
  });
}
const tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
async function settle() { for (let i = 0; i < 20; i++) await tick(); }
function pressed(d, label) {
  return Array.prototype.filter.call(d.querySelectorAll("button"), function (b) { return b.textContent.indexOf(label) === 0 && b.getAttribute("aria-pressed") === "true"; })[0];
}

(async function () {
  let m = await mount("crs/open");
  await settle();
  check("#commons/lists/crs/open presses No rule or decision", !!pressed(m.d, "No rule or decision"), m.d.body.textContent.slice(0, 200));
  check("that filter keeps the group no rule places", /3 hours in Open One/.test(m.d.body.textContent) && !/3 hours in Ruled/.test(m.d.body.textContent) && !/3 hours in Solo/.test(m.d.body.textContent));
  const names = Array.prototype.filter.call(m.d.querySelectorAll("button"), function (b) { return b.textContent.indexOf("Name to check") === 0; })[0];
  names.click();
  await settle();
  check("Name to check keeps the divergent official title", /3 hours in Ruled/.test(m.d.body.textContent) && !/Open One/.test(m.d.body.textContent));
  check("the address follows the filter", m.w.CPL_CANONICAL_LISTS.address() === "commons/lists/crs/names", m.w.CPL_CANONICAL_LISTS.address());

  m = await mount("crs");
  await settle();
  const confirmsBefore = m.confirms.length;
  m.d.querySelector(".ccol-curate").click();
  await settle();
  check("painting Curate does not open a confirm dialog", m.confirms.length === confirmsBefore);
  const ok = Array.prototype.filter.call(m.d.querySelectorAll(".ccol-side button"), function (b) { return b.textContent.trim() === "Confirm as it stands"; })[0];
  ok.click();
  await settle();
  const saved = m.writes.filter(function (w) { return /cr_reference_decisions/.test(w.url); })[0];
  check("Confirm saves the text as it stands, with the group's wordings, and does not ask first",
    saved && saved.body[0].decision === "confirmed" && saved.body[0].canonical === "3 hours in Open One"
    && saved.body[0].members.join("|") === "3 hours in Open One|3 units in Open One" && m.confirms.length === confirmsBefore,
    saved && JSON.stringify(saved.body[0]));
  const aside = Array.prototype.filter.call(m.d.querySelectorAll(".ccol-side button"), function (b) { return b.textContent.trim() === "Not a topic"; })[0];
  check("Not a topic is still a word on the card", !!aside);

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : " — " + r[2])); });
  console.log(results.length - failed.length + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
