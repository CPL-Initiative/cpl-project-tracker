// What a list's details say (College Collections): no internal name reaches the page. Sky and COBIx are the team's own words for its helpers, a
// session, a pull request or a memory row means nothing to a reader, and the details never name Sam (his rules of 2026-11-24 and 2026-12-18).
// On 2026-12-26 the live page printed one of these in the Note of 65 of the 247 common subjects. Run: node tests/cc_no_internal_names.test.js
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
process.chdir(path.join(__dirname, ".."));
const results = [], check = (name, ok, more) => results.push([name, !!ok, more]);
const INTERNAL = /\bCOBIx\b|\bSam Lee\b|\b(?:by|to|for|with) Sam\b|\bSam['’]s (?:ruling|decision|call|word|pick)\b|\bSky \d|\(S[5-9]\d\dn?\)|\((?:[^()]*,\s*)?#\d{3,5}\s*[,)]|\b[a-z]+-[a-z0-9-]+-sam-\d{4}|\br-[a-z0-9-]+-\d{4}-\d\d-\d\d/;
const src = fs.readFileSync("commons_canonical_lists.js", "utf8"), hook = src.replace("    cleanDetail: cleanDetail,", "    cleanDetail: cleanDetail, _rows: function (k) { return bagFor(k); }, _lists: LISTS, _note: plainNote,");
check("(0) the test can read the page's rows", hook !== src);
const SRC = ["commons.js", "commons_save.js", "commons_jobs.js"].filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, "utf8")).concat(hook);
const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/subjects", runScripts: "dangerously" }), w = dom.window, s = { email: "reviewer@example.org", access_token: "t" };
w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({}, x || {}) };
const answer = (ok, body) => Promise.resolve({ ok, status: ok ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body) });
w.fetch = (url) => { const u = decodeURIComponent(String(url)), f = u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0]; return /supabase\.co/.test(u) ? answer(true, []) : fs.existsSync(f) ? answer(true, fs.readFileSync(f, "utf8")) : answer(false, ""); };
SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* Every word a row can print: its title, its status, and all that its details hold. */
const words = (x, out) => { if (typeof x === "string") out.push(x); else if (Array.isArray(x)) x.forEach((y) => words(y, out)); else if (x && typeof x === "object") Object.keys(x).forEach((k) => { if (!/^(uid|url|href|entryUrl|address|reviewer_email|mq)$/.test(k)) words(x[k], out); }); return out; };
(async () => {
  const L = w.CPL_CANONICAL_LISTS, root = w.document.getElementById("commons-root"), read = {};
  for (const k of L._lists) {
    await L.boot(root, k); for (let i = 0; i < 60 && !L._rows(k).ready; i++) await wait(100);
    const rows = L._rows(k).rows, hits = []; read[k] = rows.length;
    rows.forEach((r) => { const t = words(r, []).filter((x) => INTERNAL.test(x))[0]; if (t) hits.push(r.title + ": " + t.match(new RegExp(".{0,50}(?:" + INTERNAL.source + ").{0,40}"))[0]); });
    check("(A) " + k + ": no internal name in " + rows.length + " rows", !hits.length, hits.length + " rows, such as " + hits.slice(0, 3).join(" / "));
  }
  check("(B) ⭐ the common subjects were read, and the lists that need no sign-in to the database", read.subjects > 240 && Object.values(read).filter((n) => n > 0).length >= 8, JSON.stringify(read));
  const f = L._note;
  check("(C) ⭐ the words around an internal label stay", f("Code AERN from AERO (S749): the ruling, COBIx's list (#3951). Avoided AERO.") === "Code AERN from AERO: the ruling, COBI's list. Avoided AERO.", f("Code AERN from AERO (S749): the ruling, COBIx's list (#3951). Avoided AERO."));
  check("(C) ⭐ a number inside a longer aside goes, and so does the name on a ruling", f("Its own code (COBIx's list, #3951). Sam's ruling (#4791)") === "Its own code (COBI's list). A reviewer's ruling", f("Its own code (COBIx's list, #3951). Sam's ruling (#4791)"));
  check("(C) ⭐ a fire course keeps its number, and so does a school's own provider number", f("Fire S130 (S190), Exhibit #12") === "Fire S130 (S190), Exhibit #12" && f("CNA Classes (NAC #7257)") === "CNA Classes (NAC #7257)" && L._rows("courses").rows.filter((r) => /\(S13[01]\)/.test(r.title)).length === 2);
  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")));
  console.log(results.length - bad.length + "/" + results.length + " checks passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
