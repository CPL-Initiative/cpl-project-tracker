// The site's public key stands in one file, cpl_api.js, and every page reads it there (S881; Sam approved it on
// December 31, 2026). Before it, each page script carried its own copy, so a new key meant a change in 58 files.
//
// What can go wrong, and the check that fails when it does:
//   (a) a script or a page carries its own copy again, the older kind or the newer: the next change of key misses it. The
//       files still to come are named in STILL, and a file leaves that list in the change that converts it;
//   (b) a page loads a script that reads the shared file and leaves the shared file out, or loads it too late: every call
//       on that page is refused, and a test that loads the script by hand never sees it;
//   (c) a visitor's call carries an Authorization header, or a signed-in person's call carries something other than their
//       token: this kind of key is not a token, and a server function that checks tokens refuses it there;
//   (d) the shared file does not arrive: the page says it cannot reach the data, as on any refused call, and holds no
//       second key to fall back on.
// Each check is shown failing on a planted fault, so a guard that stops seeing says so here.
//
// Run: node tests/public_key_one_file.test.js
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const git = (args) => { try { return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 }).split("\0").filter(Boolean); } catch (e) { if (e.status === 1) return []; throw e; } };
const SHARED = "cpl_api.js";
const API = require("../" + SHARED);
const PAGES = ["*.js", "*.mjs", "*.html"];

// The page files still to come: each holds a copy until the second part of this change. None joins the list.
const STILL = `activity_summaries.js admin.js adopt_panel.js annual_report.js assoc_editor.js budget_editor.js budget_ledger.js
  card_raci.js card_updates.js cloudflare-worker-proxy.js cobi_brand.js coci_lookup.js college_briefing.js college_cpl_workbook.js
  college_identity.js commons_canonical_lists.js comms.js contracts.js cpl_chat.js cpl_funding.js cpl_memory.js cpl_news.js
  cpl_pathways.js cpl_session.js cpl_stories.js fact-sheet/factsheet_edit.js first_light.js governance.js gr_priorities.js
  kb-portal/config.js library.js map_cleanup_views.js map_data_quality.js map_export.js map_team_queue.js map_users.js
  master_report.js mission_control.js nav_overlay.js nc_learning_partners.js program_requirements.js project_lifecycle.js
  projects_editor.js prototype/ccr_universe.js prototype/skyview.html raci.js report_generator.js reviewer_signin.js
  sierra/sierra.js sierra_training.js statewide_interactive.js team_phrase.js team_phrases.js tests/worker_credential.test.js
  tmc_builder.js workplan_goals.js`.split(/\s+/);
// The budget letters' own database is another project with its own key, in these two files.
const OTHER_PROJECT = ["budget-support/web/config.js", "kb-portal/config.js"];

// ── the shared file ──
check("the shared file names the project's address and a key of the newer kind", API.url === "https://hvuwhnbuahrtptokpqfh.supabase.co" && /^sb_publishable_[\w-]{20,}$/.test(API.key));
check("⭐ (c) a visitor's headers are the key on apikey and no Authorization", JSON.stringify(API.headers()) === JSON.stringify({ apikey: API.key })
  && [null, undefined, ""].every((t) => !("Authorization" in API.headers(t))));
check("⭐ (c) a signed-in person's headers carry their own token", API.headers("a.b.c").Authorization === "Bearer a.b.c" && API.headers("a.b.c").apikey === API.key);
check("⭐ (c) the key never goes on Authorization, even where a caller passes it as a token", !("Authorization" in API.headers(API.key)));
{
  const extra = { Prefer: "return=minimal", "x-team-pass": "words" }, h = API.headers(null, extra);
  check("more headers join the call, and the caller's own object stays as it was", h.Prefer === "return=minimal" && h["x-team-pass"] === "words" && Object.keys(extra).length === 2 && h !== extra);
}

// ── (a) one copy of the key ──
const PROJECT = new URL(API.url).hostname.split(".")[0];
// The keys of this project in a text, the older kind by the project it names. A key written in pieces ("ab" + "cd") is read whole.
function keysIn(text, file) {
  const t = text.replace(/["'`]\s*\+\s*["'`]/g, "");
  const older = (t.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g) || []).filter((k) => {
    try { return JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString("utf8")).ref === PROJECT; } catch (e) { return false; } });
  const newer = (t.match(/sb_publishable_[\w-]+/g) || []).filter((k) => k === API.key || !OTHER_PROJECT.includes(file));
  return older.concat(newer);
}
const holders = git(["grep", "-lzE", "eyJ|sb_publishable_", "--"].concat(PAGES)).filter((f) => keysIn(read(f), f).length);
const strays = holders.filter((f) => f !== SHARED && !STILL.includes(f));
check("⭐ (a) no script or page outside the list carries a copy of the key", strays.length === 0, strays.join(", ") + " (read it from " + SHARED + ": CPL_API.headers())");
const done = STILL.filter((f) => !holders.includes(f));
check("⭐ (a) every file on the list still carries one, so a converted file leaves the list", done.length === 0, done.join(", "));
check("(a) the list only shrinks: 56 files on its first day", STILL.length <= 56 && new Set(STILL).size === STILL.length, String(STILL.length));
check("(a) the shared file carries the one copy", keysIn(read(SHARED), SHARED).length === 1);
{
  // Planted keys are built here, so this file holds none itself.
  const jwt = (ref) => [{ alg: "HS256" }, { ref, role: "anon" }, "signature"].map((x) => Buffer.from(JSON.stringify(x)).toString("base64url")).join(".");
  const older = jwt(PROJECT), other = jwt("another"), unnamed = ["sb", "publishable", "someotherkey"].join("_");
  check("(a) a planted copy is seen: the older kind, the newer, one written in pieces, and a newer key nobody named",
    keysIn('var K = "' + older + '";', "x.js").length === 1 && keysIn("const K = '" + API.key + "'", "x.js").length === 1
    && keysIn('var K = "' + older.slice(0, 30) + '" +\n  "' + older.slice(30) + '";', "x.js").length === 1 && keysIn('k("' + unnamed + '")', "x.js").length === 1);
  check("(a) a stand-in token and another project's key are not this project's", keysIn('var T = "a.b.c", J = "' + other + '";', "x.js").length === 0
    && keysIn('k = "' + unnamed + '"', OTHER_PROJECT[0]).length === 0);
}

// ── (b) a page loads the shared file before any script that reads it ──
const scripts = git(["ls-files", "-z", "--"].concat(PAGES)).filter((f) => !/^(tests|chatbox)\//.test(f));
const readers = new Set(git(["grep", "-lzw", "CPL_API", "--"].concat(PAGES)).filter((f) => f !== SHARED && !/^(tests|chatbox)\//.test(f)));
// A script that loads a reader by name is one too: the Catalog fetches evidence.js when a request opens.
function withLoaders(set, namers) {
  const all = new Set(set);
  for (let grew = true; grew;) {
    grew = false;
    [...all].filter((f) => /\.m?js$/.test(f)).forEach((f) => namers(path.basename(f)).forEach((n) => { if (!all.has(n) && n !== SHARED) { all.add(n); grew = true; } }));
  }
  return all;
}
const needs = withLoaders(readers, (base) => git(["grep", "-lzE", "[\"'`/]" + base.replace(/\./g, "\\.") + "(\\?[^\"'`]*)?[\"'`]", "--", "*.js", "*.mjs"]).filter((f) => !/^(tests|chatbox)\//.test(f) && !/(^|\/)a11y\.config\.js$/.test(f)));
// The page's fault, or "": its first script that needs the shared file, and where the shared file stands.
function late(html, page, need) {
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi, text = html.replace(/<!--[\s\S]*?-->/g, "");
  let m, at = 0, shared = null, first = null;
  while ((m = re.exec(text))) {
    at++;
    const src = (/\bsrc\s*=\s*["']([^"']+)["']/i.exec(m[1]) || [])[1];
    const file = src && !/^(https?:)?\/\//.test(src) ? path.posix.normalize(path.posix.join(path.posix.dirname(page), src.split(/[?#]/)[0])) : "";
    if (file === SHARED && shared === null) shared = { at, plain: !/\b(defer|async)\b|type\s*=\s*["']module/i.test(m[1]) };
    else if (first === null && (need.has(file) || (!src && /\bCPL_API\b/.test(m[2])))) first = { at, name: file || "an inline script" };
  }
  if (!first) return "";
  if (!shared) return page + " loads " + first.name + " and never " + SHARED;
  if (!shared.plain) return page + " loads " + SHARED + " with defer, async or as a module, so it can run after " + first.name;
  return shared.at < first.at ? "" : page + " loads " + first.name + " before " + SHARED;
}
const pages = scripts.filter((f) => /\.html$/.test(f)), faults = pages.map((p) => late(read(p), p, needs)).filter(Boolean);
check("⭐ (b) every page that loads a script reading the shared file loads the shared file first", faults.length === 0, faults.join("; "));
const loading = pages.filter((p) => new RegExp("<script[^>]+src=[\"'][./]*" + SHARED.replace(".", "\\.")).test(read(p)));
check("(b) the pages that load it are found: the Library, the Catalog and its evidence page", ["library/index.html", "library/adopt/index.html", "library/adopt/evidence/index.html"].every((p) => loading.includes(p)), loading.join(", "));
check("(b) the scripts that read it are found, and the Catalog needs it for evidence.js too", ["library/public_library.js", "library/adopt/adopt.js", "library/adopt/evidence.js"].every((f) => readers.has(f))
  && withLoaders(new Set(["library/adopt/evidence.js"]), (b) => (b === "evidence.js" && /["']\.\/evidence\.js["']/.test(read("library/adopt/adopt.js")) ? ["library/adopt/adopt.js"] : [])).has("library/adopt/adopt.js"));
{
  const need = new Set(["library/x.js"]), tag = (s, more) => '<script src="' + s + '"' + (more || "") + "></script>";
  const p = (...tags) => late("<body>" + tags.join("\n") + "</body>", "library/index.html", need);
  check("(b) a planted page fails without the shared file, after the script, deferred, commented out, or by a path that misses it",
    /never/.test(p(tag("./x.js"))) && /before/.test(p(tag("./x.js"), tag("../cpl_api.js"))) && /defer/.test(p(tag("../cpl_api.js", " defer"), tag("./x.js")))
    && /never/.test(p("<!-- " + tag("../cpl_api.js") + " -->", tag("./x.js"))) && /never/.test(p(tag("./cpl_api.js"), tag("./x.js"))));
  check("(b) a planted page passes with it first, stamped or not, and a page with no such script needs nothing", p(tag("../cpl_api.js?v=0a1b2c3d"), tag("./x.js?v=1")) === "" && p(tag("./y.js")) === "");
  check("(b) a page's own inline script counts as one that reads it", /never/.test(late("<script>fetch(u, { headers: CPL_API.headers() })</script>", "library/index.html", new Set())));
}

// ── (c), (d) the pages themselves, with the scripts their own tags name, in the tags' order ──
function open(page, address, answer, opts) {
  const w = new JSDOM(read(page), { url: address, runScripts: "outside-only", pretendToBeVisual: true }).window, calls = [];
  w.Element.prototype.scrollIntoView = function () {};
  w.TextDecoder = TextDecoder;
  w.fetch = function (url, init) {
    url = String(url);
    if (url.indexOf(API.url) !== 0) return Promise.resolve(answer(url) || { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    const h = (init && init.headers) || {};
    calls.push({ url, headers: h });
    // The database refuses a call with no key, and one whose Authorization is no token.
    const ok = h.apikey === API.key && (!h.Authorization || /^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(h.Authorization));
    return Promise.resolve(ok ? { ok: true, status: 200, json: () => Promise.resolve(answer(url) || []) } : { ok: false, status: 401, json: () => Promise.reject(new Error("401")) });
  };
  const re = /<script\b([^>]*)\bsrc="([^"]+)"([^>]*)>/g;
  let m;
  while ((m = re.exec(read(page)))) {
    const file = path.posix.normalize(path.posix.join(path.posix.dirname(page), m[2]));
    if (/\bdefer\b/.test(m[1] + m[3]) || (opts && opts.without === file)) continue;
    Object.defineProperty(w.document, "currentScript", { value: { src: new URL(m[2], address).href }, configurable: true });
    w.eval(read(file));
  }
  return { w, d: w.document, calls };
}
const settle = (ms) => new Promise((r) => setTimeout(r, ms || 60));
const plain = (c) => c.headers.apikey === API.key && !Object.keys(c.headers).some((k) => /^authorization$/i.test(k));
const SITE = "https://cpl-initiative.github.io/cpl-project-tracker/";
const PIECE = [{ slug: "x", title: "A piece", kind: "document", url: "https://example.org/x", made_on: "2026-10-20", topics: [] }];
const CATALOG = { written_at: "2026-11-06T12:00:00Z", counts: { settled: 1 }, colleges: [["Alpha College", "Alpha", "Alpha CCD", "Bay Area (Region 3)", "B"], ["Beta College", "Beta", "Beta CCD", "Bay Area (Region 3)", "B"]], sectors: { "11": "Computer Sciences" },
  types: ["Industry Certification"], credentials: [{ t: "CompTIA Security+", i: "CompTIA", y: [0], s: "11", p: 3, a: [[0, 3, "CIS 75"]], m: [["MAP-A", 0, ""]] }], review: [] };
const own = (body) => ({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
const files = (url) => (/supabase/.test(url) ? (/cpl_library_public/.test(url) ? PIECE : []) : /adopt_data\.json/.test(url) ? own(CATALOG) : /adopt_more\.json/.test(url) ? own({ held: [], harvested: [] })
  : /adopt_ai\.json/.test(url) ? own({ by_exhibit: {} }) : null);

(async () => {
  let t = open("library/index.html", SITE + "library/", files);
  await settle();
  check("⭐ (c) the public Library reads as a visitor: the key on apikey, no Authorization", t.calls.length === 1 && t.calls.every(plain) && t.d.querySelectorAll("#lib-grid .piece").length === 1, JSON.stringify(t.calls));
  t = open("library/index.html", SITE + "library/", files, { without: SHARED });
  await settle();
  check("⭐ (d) without the shared file the Library says it could not load, and sends no key", /could not be loaded just now \(401\)/.test(t.d.getElementById("lib-state").textContent)
    && t.calls.length === 1 && !t.calls[0].headers.apikey && !t.d.querySelector("#lib-grid .piece"), t.d.getElementById("lib-state").textContent);

  t = open("library/adopt/index.html", SITE + "library/adopt/", files);
  await settle(200);
  const reads = t.calls.map((c) => c.url.split("/rpc/")[1]).sort();
  check("⭐ (c) the Catalog's two reads go as a visitor's", reads.join() === "credential_priority_counts,credential_submissions_verified" && t.calls.every(plain), JSON.stringify(t.calls));

  const ask = "?credential=CompTIA%20Security%2B&issuer=CompTIA&college=Beta%20College&course=CIS%2075";
  t = open("library/adopt/evidence/index.html", SITE + "library/adopt/evidence/" + ask, files);
  await t.w.CPL_EVIDENCE.start();
  t.d.getElementById("ev-letter").click();
  await settle();
  check("⭐ (c) the evidence page reads the outcomes and the college's contact as a visitor", t.calls.map((c) => /\/v1\/(\w+)\?/.exec(c.url)[1]).join() === "course_outcomes,map_college_contacts_pub" && t.calls.every(plain), JSON.stringify(t.calls));

  const passed = results.filter((r) => r[1]).length;
  results.forEach((r) => { if (!r[1]) console.log("FAIL  " + r[0] + (r[2] ? "\n      " + String(r[2]).slice(0, 900) : "")); });
  console.log(passed + "/" + results.length + " checks passed");
  process.exit(passed === results.length ? 0 : 1);
})().catch((e) => { console.log("FAIL  driver threw: " + (e && e.stack)); process.exit(1); });
