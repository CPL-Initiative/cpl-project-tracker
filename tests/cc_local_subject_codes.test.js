// Local subject codes, a list inside the Subjects card of College Collections (#commons/lists/local_codes; retirement plan, item 14, part 1).
// It is read from the same file and by the same rule as the codes round, so the two can never disagree. Guarded here:
//   (A) every code of every college is one row, none dropped and none twice;
//   (B) each filter's number is the file's own count, taken here from the raw columns;
//   (C) under/<common subject> and at/<college> hold exactly those rows (a word search would add a name that ends in the same letters),
//       and the page names the one it shows;
//   (D) the rows with no curated common subject are the ones the codes round asks about, no more and no fewer, and each says so;
//   (E) a row's link finds its own code at its own college and no other, also where a code or a college's name sits inside another;
//   (F) the link opens the round on that code, the address keeps it, and Back to the list returns to every waiting code;
//   (G) a common subject's details lead to its local codes;
//   (H) no internal word for a source reaches the page;
//   (K) a link is a web page, never a file of ours, and a code marked as not a subject stands under none (COBIx on #5512);
//   (M) the pick an item shows is that college's own, and one that rests on the letters alone says it is statewide;
//   (L) an address without a code shows the whole list again, and Refresh or a new sign-in keeps the code that was looked up (the same).
//   Run: node tests/cc_local_subject_codes.test.js
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
process.chdir(path.join(__dirname, ".."));
const J = require("../commons_jobs.js");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim();
const settle = async () => { for (let i = 0; i < 60; i++) await new Promise((r) => setTimeout(r, 0)); };
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_save.js", "commons_canonical_lists.js"].map((f) => fs.readFileSync(f, "utf8"));
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));

const F = {}; J.JOBS.codes.files.concat(J.localCodes.files).forEach((f) => { F[f] = F[f] || read(f); });
const FILTERS = "kb/status/commons_filters.json", made = require("path").join(require("os").tmpdir(), "commons_filters_" + process.pid + ".json");
require("child_process").execFileSync("python3", ["kb/_build_commons_filters.py", "--out", made], { stdio: ["ignore", "ignore", "inherit"] });   // written to a file, as the Pages deploy does
F[FILTERS] = JSON.parse(fs.readFileSync(made, "utf8"));
const T = F["kb/status/local_subject_titles.json"], raw = [];
T.colleges.forEach((x) => x.rows.forEach((r) => { const d = { slug: x.slug, college: x.college }; T.columns.forEach((c, i) => { d[c] = r[i]; }); raw.push(d); }));
const filed = (d) => d.title_state === "not_a_subject" ? "" : d.common || "";
const rows = J.localCodes.rows(F), idOf = (r) => r.slug + "|" + r.code;

/* (A) */
check("(A) ⭐ every code of every college is a row", rows.length === raw.length && raw.length > 5000, rows.length + " of " + raw.length);
check("(A) each once: a college and a code name one row", new Set(rows.map(idOf)).size === rows.length, rows.length - new Set(rows.map(idOf)).size + " twice");

/* (D) the round's own items, and the rows that say they are open */
const items = J.JOBS.codes.pick(F).round, asked = new Set(), open = new Set(rows.filter((r) => r.open).map(idOf));
items.forEach((x) => x.open.forEach((o) => asked.add(o.id.replace(/^SUBJ:|\|credit$/g, ""))));
check("(D) ⭐ the open rows are the ones the round asks about, no more and no fewer", open.size === asked.size && [...open].every((k) => asked.has(k)) && open.size > 0, open.size + " open, " + asked.size + " asked");

/* (M) the pick shown is that college's own wherever it has one, and every other one says it is statewide (COBIx on #3358, 2027-01-01) */
const PICK = {}, ROW = {}, NAMED = F["kb/discipline_canonical_subj4.json"].disciplines, codeOf = (n) => (NAMED[n] || {}).canonical_subj4;
(F["kb/status/local_subject_recommendations.json"].colleges || []).forEach((x) => x.rows.forEach((r) => { PICK[x.slug + "|" + r.code] = r.common; }));
raw.forEach((d) => { ROW[d.slug + "|" + d.code] = d; });
const wrong = [], shownAs = { own: 0, statewide: 0, none: 0 };
items.forEach((x) => {
  const id = x.open[0].id.replace(/^SUBJ:|\|credit$/g, ""), d = ROW[id], r = PICK[id], first = x.reads[0];
  const own = d.common ? (/^(cobi|family_rule)$/.test(d.common_source) ? d.common : "") : r && r.code && r.from !== "same_code_statewide" ? r.code : "";
  shownAs[!first ? "none" : first.statewide ? "statewide" : "own"] += 1;
  if (own ? !first || first.statewide || codeOf(first.to[0]) !== own : first && !first.statewide) wrong.push(id + ": " + (first ? first.to[0] : "none") + (own ? ", its own is " + own : ", unlabeled"));
});
check("(M) ⭐ each item is one college's code, and its pick is that college's own, else one marked statewide", items.every((x) => x.open.length === 1) && shownAs.own > 0 && !wrong.length, JSON.stringify(shownAs) + " " + wrong.slice(0, 4).join("; "));

/* (E) */
const find = J.JOBS.codes.pick(F).find, credit = rows.filter((r) => r.credit), tried = credit.filter((r, i) => i % 45 === 0 || /[^A-Z0-9 ]/.test(r.code) && i % 5 === 0 || /,/.test(r.code) || /^(Mission College|West )/.test(r.college) && i % 6 === 0);
const lost = [], other = [];
tried.forEach((r) => {
  const L = find(r.code + ", " + r.college, {});
  if (!L[0] || !L[0].open.some((o) => o.code === r.code && o.college === r.college)) lost.push(idOf(r));
  if (L.some((x) => x.open.some((o) => o.college !== r.college))) other.push(idOf(r));
});
check("(E) ⭐ a row's link finds its own code first (" + tried.length + " tried)", tried.length > 150 && !lost.length, lost.slice(0, 4).join("; "));
check("(E) ⭐ and no other college's", !other.length, other.slice(0, 4).join("; "));
const west = find("ENGL, west", {});
check("(E) a part of a name still finds every college that holds it", west.length > 1 && west.every((x) => /west/i.test(x.open[0].college)), west.length);
const engl = credit.filter((r) => r.code === "ENGL");
check("(E) ⭐ a code alone finds every college that prints it, each once and none left out", engl.length > 20 && engl.every((r) => find("ENGL", {}).filter((x) => x.open[0].college === r.college).length === 1), engl.length + " colleges, " + find("ENGL", {}).length + " found");

/* The page, on the committed files. */
function mount(tail) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/" + tail, runScripts: "dangerously" }), w = dom.window, store = { cpl_team_pass: "phrase" };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const s = { email: "reviewer@example.org", access_token: "t" };
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k", Authorization: "Bearer k" }, x || {}) };
  const answer = (ok, body) => Promise.resolve({ ok, status: ok ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body) });
  const seen = [];
  w.fetch = (url) => {
    const u = decodeURIComponent(String(url)), f = u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0];
    seen.push(f);
    if (/supabase\.co/.test(u)) return answer(true, []);
    return F[f] ? answer(true, F[f]) : fs.existsSync(f) ? answer(true, fs.readFileSync(f, "utf8")) : answer(false, "");
  };
  SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
  const d = w.document, $ = (q) => d.querySelector(q);
  const go = async (to) => { w.location.hash = "#commons/lists/" + to; await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), to); await settle(); };
  return { w, d, $, go, seen, hash: () => w.location.hash, pressed: () => txt(Array.from(d.querySelectorAll('#ccol-panel .ccol-tools [aria-pressed="true"]')).pop()), note: () => txt($(".ccol-note")), all: () => txt($("#commons-root")),
    press: async (b) => { b.click(); await settle(); }, round: () => txt($("#ccol-round")) };
}
const num = (n) => n.toLocaleString("en-US");

(async function () {
  const p = mount("local_codes"); await p.go("local_codes");
  /* (B) */
  const want = { "Not curated": open.size, "Not a subject": raw.filter((d) => d.title_state === "not_a_subject").length, "Noncredit only": raw.filter((d) => !d.credit_courses && d.noncredit_courses).length,
    "Catalog only": raw.filter((d) => d.side === "catalog").length, "State list only": raw.filter((d) => d.side === "state").length, "All local subject codes": raw.length };
  Object.keys(want).forEach((k) => {
    const b = Array.from(p.d.querySelectorAll("#ccol-panel .ccol-tools button")).filter((x) => txt(x).indexOf(k + " (") === 0)[0];
    check("(B) ⭐ " + k + " reads " + num(want[k]), b && txt(b) === k + " (" + num(want[k]) + ")" && want[k] > 0, txt(b));
  });
  /* (C) */
  const by = {}; raw.forEach((d) => { if (filed(d)) by[filed(d)] = (by[filed(d)] || 0) + 1; });
  const least = Object.keys(by).sort((a, b) => by[a] - by[b] || (a < b ? -1 : 1))[0], most = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
  for (const code of ["ARTS", most, least]) {
    await p.go("local_codes/under/" + code);
    const n = raw.filter((d) => filed(d) === code).length;
    check("(C) ⭐ under/" + code + " shows the " + num(n) + " codes under it", n > 0 && new RegExp("of " + num(n) + " loaded").test(p.note()) && new RegExp("^Under " + code + " .+ \\(" + num(n) + "\\)$").test(p.pressed()) && p.hash() === "#commons/lists/local_codes/under/" + code, p.pressed() + " | " + p.note());
  }
  const mission = T.colleges.filter((x) => x.college === "Mission College")[0] || T.colleges[0];
  await p.go("local_codes/at/" + mission.slug);
  check("(C) ⭐ at/<college> shows that college's codes and no other's", p.pressed() === mission.college + " (" + num(mission.rows.length) + ")" && new RegExp("of " + num(mission.rows.length) + " loaded").test(p.note()), p.pressed());
  /* (D) */
  await p.go("local_codes/open");
  check("(D) an open row with a pick says it is not curated", Array.from(p.d.querySelectorAll(".ccol-table tbody tr")).every((tr) => /None yet|Not curated/.test(txt(tr))) && /Not curated/.test(txt(p.$(".ccol-table tbody"))));
  /* (F) */
  const row = Array.from(p.d.querySelectorAll(".ccol-table tbody tr")).filter((tr) => /Not curated/.test(txt(tr)))[0], said = row ? Array.from(row.querySelectorAll("td:first-child > *")).map(txt) : [];
  const one = credit.filter((r) => said[0] === r.code + (r.name ? " · " + r.name : "") && said[1] === r.college)[0] || {};
  if (row) await p.press(row.querySelector(".ccol-item-btn"));
  const link = p.$("#ccol-code-round"), to = link && link.getAttribute("href");
  check("(F) a code's details name its common subject as not curated, and offer to change it", row && link && txt(link) === "Edit this code" && link.getAttribute("aria-label") === "Edit this code: its common subject or its name" && /, not curated/.test(p.all()), one.code + " at " + one.college + ": " + txt(link));
  if (to) await p.go(to.slice("#commons/lists/".length));
  check("(F) ⭐ the link opens the round on that code at that college alone", /Item 1 of 1 for /.test(p.round()) && txt(p.$("#ccol-round .ccol-ai-name")) === one.code + ", " + one.college
    && new RegExp("\\. " + num(one.credit) + " credit").test(p.round()), p.round().slice(0, 260));
  check("(F) ⭐ and the address keeps it", decodeURIComponent(p.hash()) === "#commons/lists/subjects/job/codes/" + one.code + ", " + one.college, p.hash());
  const back = p.$("#ccol-find-back"); if (back) await p.press(back);
  check("(F) ⭐ Back to the list returns to every waiting code, at the round's own address", back && p.hash() === "#commons/lists/subjects/job/codes" && /10 in this batch/.test(p.round()), p.hash() + " " + p.round().slice(0, 120));
  await p.go("subjects/job/codes/ENGL"); const first = p.round();
  await p.go("subjects/job/codes/MATH");
  check("(F) a second link opens its own code while the round is open", /for ENGL\./.test(first) && /for MATH\./.test(p.round()), p.round().slice(0, 120));
  const box = p.$("#ccol-find"); box.value = "AHS, Foothill"; box.form.dispatchEvent(new p.w.Event("submit", { bubbles: true, cancelable: true })); await settle();
  check("(F) ⭐ a code typed in Find joins the address, so it can be sent to someone", decodeURIComponent(p.hash()) === "#commons/lists/subjects/job/codes/AHS, Foothill" && /for AHS, Foothill\./.test(p.round()), p.hash() + " " + p.round().slice(0, 90));
  await p.go("subjects/job/codes/ZZQX");
  check("(F) a code nobody prints says so, and the round keeps its list", /No local code with credit courses starts with ZZQX/.test(p.round()) && /10 in this batch/.test(p.round()));
  /* (G) */
  const per = F[FILTERS].subjects.local_codes, all = JSON.parse(fs.readFileSync("kb/discipline_canonical_subj4.json", "utf8")).disciplines, bare = Object.keys(all).filter((n) => /^[A-Za-z]+$/.test(n) && !per[all[n].canonical_subj4]);
  check("(G) ⭐ the small file's counts are the rows each filter shows", Object.keys(per).every((c) => per[c] === raw.filter((d) => filed(d) === c).length) && raw.filter(filed).length === Object.values(per).reduce((t, n) => t + n, 0), Object.keys(per).length);
  await p.go("subjects/Accounting"); await p.press(p.$(".ccol-table tbody .ccol-item-btn"));
  const sub = p.$("#ccol-subject-codes"), under = sub && sub.getAttribute("href").replace(/^.*\//, "");
  check("(G) ⭐ a common subject's details lead to its local codes, and say how many", !!sub && /^[A-Z]{4}$/.test(under) && sub.getAttribute("href") === "#commons/lists/local_codes/under/" + under && txt(sub) === num(per[under]) + (per[under] === 1 ? " code" : " codes") && sub.getAttribute("aria-label").indexOf("the local subject codes under " + under) > 0, sub && txt(sub));
  await p.go("subjects/" + bare[0]); await p.press(p.$(".ccol-table tbody .ccol-item-btn"));
  check("(G) ⭐ a subject with no local code says so, and offers no empty list", bare.length > 0 && !p.$("#ccol-subject-codes") && /Local subject codes\s*None yet\./.test(p.all()), bare[0]);
  /* (H) */
  await p.go("local_codes/open"); const pages = [p.all()]; await p.go("local_codes/under/ARTS"); pages.push(p.all());
  check("(H) no internal word for a source reaches the page", !pages.some((t) => /statewide_filing|family_rule|subject_map|not_a_subject|title_state|\bundefined\b|\bnull\b/.test(t)));

  check("(H) ⭐ every source of a common subject reads as words", rows.every((r) => r.common ? / /.test(r.from) : r.from === ""), [...new Set(rows.map((r) => r.from))].join(" | "));
  const from = raw.filter((d) => d.title_source === "index")[0]; await p.go("local_codes/at/" + from.slug); if (!/the catalog's index/.test(p.all())) await p.press(Array.from(p.d.querySelectorAll(".ccol-item-btn")).filter((b) => txt(b).indexOf(from.code + " ") === 0)[0]);
  check("(H) and the source of a printed name does too", /Source of the name\s*the catalog's index/.test(p.all()));

  /* (I) The list's own files are 7.6 MB: a visit that does not open it never reads them. */
  const HEAVY = ["kb/status/local_subject_titles.json", "kb/status/statewide_subject_codes.json"], part = (q, k) => txt(q.$('[data-part="' + k + '"] span')), counted = async (q) => { for (let i = 0; i < 80 && !/\d/.test(part(q, "held_codes")); i++) await settle(); };
  let v = mount("subjects"); await v.go("subjects"); await counted(v);
  check("(I) ⭐ a visit reads neither of the list's large files, and still says how many codes it holds", !v.seen.some((f) => HEAVY.includes(f)) && part(v, "local_codes") === num(raw.length) && part(v, "held_codes") === num(JSON.parse(fs.readFileSync("kb/status/held_subject_codes.json", "utf8")).codes.length), v.seen.filter((f) => HEAVY.includes(f)).join() + " " + part(v, "local_codes") + " " + part(v, "held_codes"));
  const kept = F[FILTERS]; F[FILTERS] = Object.assign({}, kept, { subjects: { local_codes: kept.subjects.local_codes } });
  v = mount("subjects"); await v.go("subjects"); await counted(v); F[FILTERS] = kept;
  check("(I) without that count the list is read, so its number is never a guess", part(v, "local_codes") === num(raw.length), part(v, "local_codes"));
  /* (J) */
  const head = (q, words) => Array.from(q.d.querySelectorAll(".ccol-table thead button")).filter((b) => txt(b).indexOf(words) === 0)[0], sorted = (q) => Array.from(q.d.querySelectorAll('.ccol-table thead [aria-sort]')).filter((h) => h.getAttribute("aria-sort") !== "none").map((h) => txt(h)).join();
  await p.go("local_codes/at/" + mission.slug); await p.press(head(p, "Courses"));
  const top = Array.from(p.d.querySelectorAll(".ccol-table tbody tr")).slice(0, 12).map((r) => +txt(r.lastElementChild).replace(/\D/g, "")), ranked = raw.filter((d) => d.slug === mission.slug).map((d) => (d.credit_courses || 0) + (d.noncredit_courses || 0)).sort((x, y) => y - x).slice(0, 12);
  check("(J) ⭐ Courses sorts, the most first", /highest first/.test(sorted(p)) && /Clear sort/.test(p.all()) && top.join() === ranked.join(), sorted(p) + " " + top.join() + " / " + ranked.join());
  await p.press(p.$('[data-part="held_codes"]'));
  check("(J) ⭐ a list with no such column opens unsorted", sorted(p) === "" && !/Clear sort/.test(p.all()), sorted(p));
  await p.press(head(p, "Courses held")); await p.press(p.$("#ccol-tab-courses"));
  check("(J) ⭐ and so does the next card's", sorted(p) === "" && !/Clear sort/.test(p.all()), sorted(p));

  /* (K) */
  const LOCAL = "kb/status/local_subject_titles.json", web = (d) => /^https?:/.test(d.address || ""), linked = raw.filter(web)[0];
  check("(K) ⭐ every link is a web page, and none the file holds is lost", rows.every((r) => !r.address || web(r)) && rows.filter((r) => r.address).length === raw.filter(web).length && raw.filter(web).length > 5000);
  check("(K) ⭐ a code marked as not a subject stands under none", rows.some((r) => r.none) && rows.every((r) => !r.none || !r.common && !r.subject && !r.from && r.sure == null));
  const made1 = T.colleges[0].rows[0].slice(), put = { code: "QQNS", printed_name: "A Made Up Name", title_state: "not_a_subject", common: "DENT", common_source: "statewide_filing", credit_courses: 3, side: "state", address: "kb/reference/coci_course_list.xlsx" };
  Object.keys(put).forEach((k) => { made1[T.columns.indexOf(k)] = put[k]; });
  F[LOCAL] = Object.assign({}, T, { colleges: [Object.assign({}, T.colleges[0], { rows: [made1] })] });
  v = mount("local_codes/none"); await v.go("local_codes/none"); if (v.$(".ccol-table tbody .ccol-item-btn")) await v.press(v.$(".ccol-table tbody .ccol-item-btn")); F[LOCAL] = T;
  check("(K) ⭐ its details say so, and show no common subject, no confidence and no file of ours", /None\. It is marked as not a subject\./.test(v.all()) && !/Every local code under|DENT|of 100|Catalog page|kb\/reference/.test(v.all()), (v.all().match(/.{0,60}(?:Every local code under|DENT|of 100|Catalog page|kb\/reference).{0,40}/) || [""])[0]);
  await p.go("local_codes/at/" + linked.slug); const its = Array.from(p.d.querySelectorAll(".ccol-item-btn")).filter((b) => txt(b).indexOf(linked.code + " ") === 0)[0]; if (its) await p.press(its);
  check("(K) a code with a catalog page still links to it", Array.from(p.d.querySelectorAll('a[target="_blank"]')).some((x) => x.getAttribute("href") === linked.address), linked.code + " at " + linked.college);
  /* (L) */
  const DEEP = "subjects/job/codes/AHS%2C%20Foothill%20College", LIST = "#commons/lists/subjects/job/codes", whole = () => p.hash() === LIST && !p.$("#ccol-find-back") && /10 in this batch/.test(p.round()), alone = (q) => decodeURIComponent(q.hash()) === LIST + "/AHS, Foothill College" && /for AHS, Foothill College\./.test(q.round());
  await p.go(DEEP); const opened = alone(p); await p.go("subjects/job/codes");
  check("(L) ⭐ the browser's Back from one code to the list shows the list", opened && whole(), p.hash() + " " + p.round().slice(0, 90));
  await p.go(DEEP); await p.go("subjects"); await p.go("subjects/job/codes");
  check("(L) and so does leaving the round and coming back", whole(), p.hash() + " " + p.round().slice(0, 90));
  await p.go(DEEP); p.w.dispatchEvent(new p.w.Event("cpl-session-changed")); await settle();
  check("(L) ⭐ a new sign-in keeps the code that was looked up", alone(p), p.hash() + " " + p.round().slice(0, 90));
  let again = null; v = mount(DEEP); v.w.CPL_COMMONS_REFRESH = { mount: (b, l, o) => { again = o.overlays; return Promise.resolve(); } };
  await v.go(DEEP); if (again) { again(); await settle(); }
  check("(L) ⭐ and so does Refresh", !!again && alone(v), v.hash() + " " + v.round().slice(0, 90));

  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")));
  console.log(results.length - bad.length + "/" + results.length + " checks passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
