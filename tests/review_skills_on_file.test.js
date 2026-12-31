// Every credential under Worth a faculty review has its issuer's skills on file, or a recorded reason (S881).
//
// The Credential Catalog lists credentials for which no California community college awards credit yet (review in
// library/adopt/adopt_data.json). The skills their issuers publish are collected in rounds,
// kb/reference/credential_skills_round_*.json, and kb/_build_credential_skills_panel.py builds the page's file from them.
//
// Guards, each a way a credential can go quiet without an error:
//   - a list filed under a spelling the page's own lookup does not make, so the page reads "None from the issuer yet";
//   - a credential with no list and no reason;
//   - a line whose document, link or reading day is missing, or a third party's word standing as the issuer's;
//   - a round added or edited and the page's file not rebuilt.
// The review list changes on its own: the daily run drops a credential the day MAP gains its title. So the checks are totals,
// and a credential listed after the last round is named here for the next round and fails nothing.
// Run from repo root: node tests/review_skills_on_file.test.js
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const results = [];
function check(name, ok, detail) { results.push([name, !!ok, detail]); }
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

// The page's own key, taken out of the page's code, never restated here.
const src = (fs.readFileSync("library/adopt/adopt.js", "utf8").match(/\n {2}function skillsKey\(c\) \{\n[\s\S]*?\n {2}\}\n/) || [""])[0];
check("the page's own skillsKey is in library/adopt/adopt.js", /return n\(c\.i\) \+ "\|" \+ n\(c\.t\);/.test(src));
const skillsKey = src ? new Function("return (" + src.trim() + ");")() : () => "";

const review = read("library/adopt/adopt_data.json").review || [];
const shipped = read("library/adopt/credential_skills.json").skills;
const DIR = "kb/reference";
// The rounds in the builder's own order, so a later round's word on a credential is the one that counts.
const rounds = fs.readdirSync(DIR).filter((f) => /^credential_skills_round_.*\.json$/.test(f)).map((f) => read(path.join(DIR, f)))
  .sort((a, b) => (a.collected + a.round < b.collected + b.round ? -1 : 1));
const rows = [].concat(...rounds.map((r) => r.credentials));
const newest = (all) => { const m = {}; all.forEach((r) => { m[r.ctid] = r; }); return m; };

const DATE = /^20\d\d-[01]\d-[0-3]\d$/, HTTPS = /^https:\/\/\S+$/, FOUND = /^found word for word on the live source, 20\d\d-\d\d-\d\d$/;
const listed = (skills, c) => { const e = skills[skillsKey(c)]; return !!(e && (e.t === "A" || e.t === "B") && e.s && e.s.length && HTTPS.test(e.u)); };
const reasoned = (r) => !!(r && r.tier !== "A" && r.tier !== "B" && r.reason && ((r.not_read || []).length || (r.documents || []).length));
// Of the credentials a round has read: those with neither a list the page finds nor a reason, and those with both.
function sort(list, by, skills) {
  const out = { neither: [], both: [], later: [] };
  list.forEach((c) => {
    const l = listed(skills, c), r = reasoned(by[c.k]);
    if (!by[c.k] && !l) out.later.push(c.t);
    else if (!l && !r) out.neither.push(c.t);
    else if (l && r) out.both.push(c.t);
  });
  return out;
}

const by = newest(rows), got = sort(review, by, shipped);
check("a round has read the review list", rounds.length > 0 && Object.keys(by).length >= 28);
check("⭐ every review credential a round has read has a list the page's own lookup finds, or a reason", got.neither.length === 0, got.neither.join("; "));
check("none has both a list and a reason for having none", got.both.length === 0, got.both.join("; "));

// The check can fail: take one list away, misspell one key, drop one reason.
const asCard = (r) => ({ t: r.name, i: r.issuer, k: r.ctid });
const first = Object.values(by).find((r) => r.tier === "A"), none = Object.values(by).find((r) => r.tier === "None");
const key = skillsKey(asCard(first)), without = Object.assign({}, shipped); delete without[key];
check("a list taken away is caught", sort([asCard(first)], by, without).neither.length === 1);
check("a list filed under another spelling is caught", sort([asCard(first)], by, Object.assign({}, without, { ["x " + key]: shipped[key] })).neither.length === 1);
check("a reason taken away is caught", !none || sort([asCard(none)], Object.assign({}, by, { [none.ctid]: Object.assign({}, none, { reason: "" }) }), shipped).neither.length === 1);

// What a round holds reaches the page whole. The builder's rule: a row gives way only to one of a better tier, or to a later one as good.
const ORDER = { A: 0, B: 1, C: 2 }, stands = {};
rows.filter((r) => r.tier === "A" || r.tier === "B").forEach((r) => { const k = skillsKey(asCard(r)); if (!stands[k] || ORDER[r.tier] <= ORDER[stands[k].tier]) stands[k] = r; });
const from = (r, s) => s.source_url || ((r.documents || [])[s.doc || 0] || {}).url;
const lost = Object.keys(stands).filter((k) => {
  const r = stands[k], e = shipped[k];
  return !(e && (ORDER[e.t] < ORDER[r.tier] || (e.t === r.tier && e.u === from(r, r.skills[0])
    && (e.v === "all") === r.skills.every((s) => FOUND.test(s.verbatim_check || r.verbatim_check))
    && JSON.stringify(e.s) === JSON.stringify(r.skills.map((s) => [s.text, s.level, s.weight || ""])))));
}).map((k) => stands[k].name);
check("⭐ every line of a round is in the page's file, in order, with its first document as the source", Object.keys(stands).length > 0 && lost.length === 0, lost.join("; "));

const names = (l) => Array.from(new Set(l.map((x) => x.name))).join("; ");
const some = (f) => rows.filter((r) => (r.skills || []).some((s) => f(s, r)));
let bad = some((s, r) => !s.text || s.text !== s.text.replace(/\s+/g, " ").trim() || ["statement", "domain"].indexOf(s.level) < 0 || !HTTPS.test(from(r, s)));
check("every line has its words, its kind and the document it came from", bad.length === 0, names(bad));
bad = rows.filter((r) => new Set((r.skills || []).map((s) => s.level + s.text)).size !== (r.skills || []).length);
check("no line stands twice under one credential", bad.length === 0, names(bad));
bad = rows.filter((r) => (r.documents || []).some((d) => !d.title || !HTTPS.test(d.url) || !DATE.test(d.read_on) || (d.updated && !DATE.test(d.updated))));
check("every document has its title, its link and the day it was read", bad.length === 0, names(bad));
bad = some((s, r) => !(s.verbatim_check || r.verbatim_check));
check("every line says whether it was found word for word in its source", bad.length === 0, names(bad));
bad = rows.filter((r) => { const n = (r.skills || []).length, can = (r.skills || []).some((s) => s.level === "statement"); return !(r.tier === "A" ? can : r.tier === "B" ? n && !can : !n); });
check("A holds what the issuer says a holder can do, B its areas alone, another tier no line", bad.length === 0, names(bad));
bad = rows.filter((r) => (r.not_read || []).some((n) => !n.what || !/^https?:\/\/\S+$/.test(n.url) || !n.why || !DATE.test(n.day)));
check("every document not read has its link, why, and the day", bad.length === 0, names(bad));
check("no internal name is in the page's file or a round", !/\bSky\b|COBIx/.test(JSON.stringify(shipped) + JSON.stringify(rounds)));

let current = "";
try { execFileSync("python3", ["kb/_build_credential_skills_panel.py", "--check"], { stdio: "pipe" }); } catch (e) { current = String(e.stderr || e.message).trim(); }
check("⭐ the page's file is what the base and the rounds build", !current, current);

if (got.later.length) console.log("Listed since the last round, and not read yet: " + got.later.join("; "));
let failed = 0;
results.forEach(([n, ok, detail]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !detail ? "" : "  [" + detail + "]")); if (!ok) failed++; });
console.log(results.length - failed + "/" + results.length + " checks passed");
process.exit(failed ? 1 : 0);
