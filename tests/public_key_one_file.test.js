// The site's public key stands in one file, cpl_api.js, and every page reads it there (S881; Sam approved it on
// December 31, 2026). Before it, each page script carried its own copy, so a new key meant a change in 58 files.
//
// What can go wrong, and the check that fails when it does:
//   (a) a script or a page carries its own copy again, the older kind or the newer: the next change of key misses it. The
//       one other holder runs on Cloudflare, where no page loads the shared file, and its copy equals the shared one. The
//       funding page's two scripts are named in STILL until that page changes;
//   (b) a page loads a script that reads the shared file and leaves the shared file out, or loads it too late: every call
//       on that page is refused, and a test that loads the script by hand never sees it;
//   (c) a visitor's call carries an Authorization header, or a signed-in person's call carries something other than their
//       token: this kind of key is not a token, and a server function that checks tokens refuses it there;
//   (d) the shared file does not arrive: the page says it cannot reach the data, as on any refused call, and holds no
//       second key to fall back on. Each script reads the shared file through one line that never throws.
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

// The worker runs on Cloudflare and is pasted there by hand, so it carries the key itself. The funding page loads the two in
// STILL, and each leaves that list in the change that has the page load the shared file. None joins either.
const WORKER = "cloudflare-worker-proxy.js", STILL = ["cpl_funding.js", "cpl_session.js"], HOLDS = [WORKER].concat(STILL);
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
const strays = holders.filter((f) => f !== SHARED && !HOLDS.includes(f));
const done = STILL.filter((f) => !holders.includes(f));
check("⭐ (a) no script or page outside the list carries a copy of the key, and a converted file leaves the list", strays.length === 0 && done.length === 0,
  strays.length ? strays.join(", ") + " (read it from " + SHARED + ": CPL_API.headers())" : done.join(", ") + " is converted: take it off STILL");
const same = (text) => keysIn(text, WORKER).join() === API.key;
check("⭐ (a) the worker's own copy is the shared file's key, so a change of key changes both", same(read(WORKER)), keysIn(read(WORKER), WORKER).map((k) => k.slice(0, 18)).join(", "));
check("(a) the shared file carries the one copy", keysIn(read(SHARED), SHARED).length === 1);
{
  // Planted keys are built here, so this file holds none itself.
  const jwt = (ref) => [{ alg: "HS256" }, { ref, role: "anon" }, "signature"].map((x) => Buffer.from(JSON.stringify(x)).toString("base64url")).join(".");
  const older = jwt(PROJECT), other = jwt("another"), unnamed = ["sb", "publishable", "someotherkey"].join("_");
  check("(a) a planted copy is seen: the older kind, the newer, one written in pieces, and a newer key nobody named",
    keysIn('var K = "' + older + '";', "x.js").length === 1 && keysIn("const K = '" + API.key + "'", "x.js").length === 1
    && keysIn('var K = "' + older.slice(0, 30) + '" +\n  "' + older.slice(30) + '";', "x.js").length === 1 && keysIn('k("' + unnamed + '")', "x.js").length === 1);
  check("(a) a worker left on another key is seen", !same(read(WORKER).split(API.key).join(older)) && !same(read(WORKER).split(API.key).join(unnamed)) && !same(read(WORKER).split(API.key).join("")));
  check("(a) a stand-in token and another project's key are not this project's", keysIn('var T = "a.b.c", J = "' + other + '";', "x.js").length === 0
    && keysIn('k = "' + unnamed + '"', OTHER_PROJECT[0]).length === 0);
}

// ── (b) a page loads the shared file before any script that reads it ──
// Tests, the server's own folder and the build tools are no part of a page; a11y.config.js lists pages and scripts by name.
const OUTSIDE = /^(tests|chatbox|scripts|tools|vendor)\/|(^|\/)a11y\.config\.js$/;
const scripts = git(["ls-files", "-z", "--"].concat(PAGES)).filter((f) => !OUTSIDE.test(f));
const readers = new Set(git(["grep", "-lzw", "CPL_API", "--"].concat(PAGES)).filter((f) => f !== SHARED && !OUTSIDE.test(f)));
// A script that loads a reader by name is one too: the Catalog fetches evidence.js when a request opens. `named` gives, for
// each script, the scripts its own text names in a string.
function withLoaders(set, named) {
  const all = new Set(set);
  for (let grew = true; grew;) {
    grew = false;
    const bases = new Set([...all].map((f) => path.basename(f)));
    Object.keys(named).forEach((f) => { if (!all.has(f) && f !== SHARED && named[f].some((n) => bases.has(n))) { all.add(f); grew = true; } });
  }
  return all;
}
const NAMES = {};
git(["grep", "-hoE", "--null", "-H", "[\"'`/][A-Za-z0-9_.-]+\\.m?js(\\?[^\"'`]{0,40})?[\"'`]", "--", "*.js", "*.mjs"]).join("\0").split("\n").forEach((line) => {
  const at = line.indexOf("\0"), f = line.slice(0, at), n = (/([A-Za-z0-9_.-]+\.m?js)/.exec(line.slice(at + 1)) || [])[1];
  if (at > 0 && n && !OUTSIDE.test(f)) (NAMES[f] = NAMES[f] || []).push(n);
});
const needs = withLoaders(readers, NAMES);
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
// The funding page and its memo load the shared file in the change that converts their two scripts. Until then each answers for
// the scripts its own tags name; cpl_funding.js names college_briefing.js too, for the one-institution view, which is off.
const LATER = ["funding-model/index.html", "funding-model/memo/index.html"];
const pages = scripts.filter((f) => /\.html$/.test(f)), faults = pages.map((p) => late(read(p), p, LATER.includes(p) ? readers : needs)).filter(Boolean);
check("⭐ (b) every page that loads a script reading the shared file loads the shared file first", faults.length === 0, faults.join("; "));
const loading = pages.filter((p) => new RegExp("<script[^>]+src=[\"'][./]*" + SHARED.replace(".", "\\.")).test(read(p)));
check("(b) the pages that load it are found: the Library, the Catalog and its evidence page", ["library/index.html", "library/adopt/index.html", "library/adopt/evidence/index.html"].every((p) => loading.includes(p)), loading.join(", "));
check("(b) the scripts that read it are found, and the Catalog needs it for evidence.js too", ["library/public_library.js", "library/adopt/adopt.js", "library/adopt/evidence.js"].every((f) => readers.has(f))
  && withLoaders(new Set(["library/adopt/evidence.js"]), NAMES).has("library/adopt/adopt.js"));
{
  const need = new Set(["library/x.js"]), tag = (s, more) => '<script src="' + s + '"' + (more || "") + "></script>";
  const p = (...tags) => late("<body>" + tags.join("\n") + "</body>", "library/index.html", need);
  check("(b) a planted page fails without the shared file, after the script, deferred, commented out, or by a path that misses it",
    /never/.test(p(tag("./x.js"))) && /before/.test(p(tag("./x.js"), tag("../cpl_api.js"))) && /defer/.test(p(tag("../cpl_api.js", " defer"), tag("./x.js")))
    && /never/.test(p("<!-- " + tag("../cpl_api.js") + " -->", tag("./x.js"))) && /never/.test(p(tag("./cpl_api.js"), tag("./x.js"))));
  check("(b) a planted page passes with it first, stamped or not, and a page with no such script needs nothing", p(tag("../cpl_api.js?v=0a1b2c3d"), tag("./x.js?v=1")) === "" && p(tag("./y.js")) === "");
  check("(b) a page's own inline script counts as one that reads it", /never/.test(late("<script>fetch(u, { headers: CPL_API.headers() })</script>", "library/index.html", new Set())));
}

// ── (c), (d) every script of a page: how it reads the shared file, and what it puts on Authorization ──
const code = scripts.filter((f) => f !== SHARED && !/^budget-support\//.test(f));
// The one line: with no shared file it hands back the caller's own headers, so the call goes out with no key and is refused.
const ONE = "function apiHeaders(token, extra) { var A = window.CPL_API; return A ? A.headers(token, extra) : (extra || {}); }";
const bare = (text) => text.replace(/<!--[\s\S]*?-->/g, "").split("\n").filter((l) => /\bCPL_API\b/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l) && l.trim() !== ONE).map((l) => l.trim().slice(0, 90));
const other = code.filter((f) => readers.has(f) && bare(read(f)).length);
check("⭐ (d) every script reads the shared file through the one line that cannot fail without it", other.length === 0, other.map((f) => f + ": " + bare(read(f)).join(" | ")).join("; "));
check("(d) a planted direct read is seen, and the line itself and a comment are not", bare("h = CPL_API.headers();").length === 1 && bare("  " + ONE + "\n  // CPL_API holds the key").length === 0);
// What a script puts after "Authorization": a person's token is never named for a key.
const keyed = (text) => (text.match(/\bauthorization\b["']?\]?\s*[:=](?!=)[^,;}\n]*/gi) || []).filter((v) => /anon|apikey|\bkey\b|CPL_API/i.test(v.replace(/^authorization/i, "")));
const wrong = code.filter((f) => !STILL.includes(f) && keyed(read(f)).length);
check("⭐ (c) no script or page puts the key on Authorization", wrong.length === 0, wrong.map((f) => f + ": " + keyed(read(f)).join(" | ")).join("; "));
check("(c) a planted one is seen in each way it was written, and a person's token is not", ['{ apikey: K, Authorization: "Bearer " + SUPABASE_ANON }', "h['Authorization'] = 'Bearer ' + A.key;", "'Authorization': `Bearer ${anonKey()}`", 'Authorization: "Bearer " + (tok || ANON)']
  .every((t) => keyed(t).length === 1) && ['h.Authorization = "Bearer " + s.access_token;', "{ Authorization: `Bearer ${bearer}` }", 'h.Authorization !== "Bearer " + h.apikey'].every((t) => keyed(t).length === 0));

// ── (c), (d) the pages themselves, with the scripts their own tags name, in the tags' order ──
// The database as a page meets it: it refuses a call with no key, and one whose Authorization is no token.
function database(w, calls, answer) {
  w.fetch = function (url, init) {
    url = String(url);
    if (url.indexOf(API.url) !== 0) return Promise.resolve(answer(url) || { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    const h = (init && init.headers) || {};
    calls.push({ url, headers: h });
    const ok = h.apikey === API.key && (!h.Authorization || /^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(h.Authorization));
    return Promise.resolve(ok ? { ok: true, status: 200, json: () => Promise.resolve(answer(url) || []) } : { ok: false, status: 401, json: () => Promise.reject(new Error("401")) });
  };
}
function open(page, address, answer, opts) {
  const w = new JSDOM(read(page), { url: address, runScripts: "outside-only", pretendToBeVisual: true }).window, calls = [];
  w.Element.prototype.scrollIntoView = function () {};
  w.TextDecoder = TextDecoder;
  database(w, calls, answer);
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

  // One COBI tab, after the scripts COBI's own page loads before it: signed out, signed in, and on the team phrase.
  const token = [{ alg: "HS256" }, { email: "reader@example.org" }, "signature"].map((x) => Buffer.from(JSON.stringify(x)).toString("base64url")).join(".");
  const tab = async (as) => {
    const w = new JSDOM('<div id="college-identity-root"></div>', { url: SITE, runScripts: "outside-only" }).window, calls = [];
    if (as.token) w.sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: as.token, email: "reader@example.org", exp: Date.now() + 3600e3 }));
    if (as.phrase) w.localStorage.setItem("cpl_team_pass", as.phrase);
    database(w, calls, (url) => (/map_colleges\?/.test(url) ? [{ college_id: 1, college_name: "Alpha College", entity_kind: "college", variants: [] }] : []));
    [SHARED, "cpl_session.js", "team_phrase.js", "college_identity.js"].filter((s) => s !== as.without).forEach((s) => w.eval(read(s)));
    w.CPL_COLLEGE_IDENTITY_TAB.activate();
    await settle();
    return { calls, text: w.document.body.textContent, say: JSON.stringify(calls).slice(0, 700) };
  };
  let c = await tab({});
  check("⭐ (c) a COBI tab signed out reads as a visitor, and its table draws", c.calls.length === 3 && c.calls.every(plain) && /Every entity \(1 of 1\)/.test(c.text), c.say);
  c = await tab({ token });
  check("⭐ (c) signed in, each of its reads carries the person's own token beside the key", c.calls.length === 3 && c.calls.every((x) => x.headers.Authorization === "Bearer " + token && x.headers.apikey === API.key), c.say);
  c = await tab({ phrase: "the words" });
  check("⭐ (c) on the team phrase the words ride in their own header, and no Authorization", c.calls.length === 3 && c.calls.every((x) => plain(x) && x.headers["x-team-pass"] === "the words"), c.say);
  c = await tab({ token, without: SHARED });
  check("(d) without the shared file the tab says the read was refused, and sends no key", /Could not read map_colleges: 401/.test(c.text) && c.calls.every((x) => !x.headers.apikey), c.say);

  const passed = results.filter((r) => r[1]).length;
  results.forEach((r) => { if (!r[1]) console.log("FAIL  " + r[0] + (r[2] ? "\n      " + String(r[2]).slice(0, 900) : "")); });
  console.log(passed + "/" + results.length + " checks passed");
  process.exit(passed === results.length ? 0 : 1);
})().catch((e) => { console.log("FAIL  driver threw: " + (e && e.stack)); process.exit(1); });
