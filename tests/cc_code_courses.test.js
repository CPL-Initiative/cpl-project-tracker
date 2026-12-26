// One local subject code by its own address, and the courses its college files under it (retirement item 14 of
// docs/reference/commons_views_retirement_plan.md: only the old Subjects page listed them). On the committed files.
//   (A) #commons/lists/local_codes/at/<college>/<CODE> shows that code alone, with its details open, and reports itself;
//   (B) a code with a space, a slash, an ampersand, a period or a parenthesis opens the same way;
//   (C) its details list the college's courses under it, each with its number, title, credit type and official number (C-ID or common course
//       number). No M-ID and no link: the file's M-IDs are from July 2026, before the re-mints;
//   (D) a code with more than 40 courses shows 40 and a button for the rest;
//   (E) a code with no course on file says so, and so does a file that cannot be read, until Refresh reads it again;
//   (F) a college's course file is read once, and only when a code's details are on the page;
//   (H) a code only the catalog prints counts the catalog's courses, and the link to its catalog page shows the site, not the whole address;
//   (G) a person who arrives signed out at a code's address and then signs in gets that code, a space in it or not.
//   Run: node tests/cc_code_courses.test.js
"use strict";
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
process.chdir(path.join(__dirname, ".."));
const results = [], check = (n, ok, why) => results.push([n, !!ok, why]);
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim();
const settle = async () => { for (let i = 0; i < 80; i++) await new Promise((r) => setTimeout(r, 0)); };
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_save.js", "commons_canonical_lists.js"].map((f) => fs.readFileSync(f, "utf8"));
const T = JSON.parse(fs.readFileSync("kb/status/local_subject_titles.json", "utf8")), CODE = T.columns.indexOf("code"), DIR = "kb/status/subject_courses/";
const fileOf = (slug) => { const d = JSON.parse(fs.readFileSync(DIR + slug + ".json", "utf8")), at = {}; d.columns.forEach((c, i) => { at[c] = i; }); return { at, codes: d.codes }; };
/* The first code of any college that a rule picks, with its courses. */
const pick = (rule) => {
  for (const x of T.colleges) {
    if (!fs.existsSync(DIR + x.slug + ".json")) continue;
    const F = fileOf(x.slug);
    for (const r of x.rows) { const L = F.codes[r[CODE]] || []; if (rule(r[CODE], L, F.at)) return { slug: x.slug, college: x.college, code: r[CODE], list: L, at: F.at }; }
  }
  return null;
};

function mount(out) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/local_codes", runScripts: "dangerously" });
  const w = dom.window, store = new Map([["cpl_team_pass", "phrase"]]), s = { email: "reviewer@example.org", access_token: "t" }, seen = [], down = new Set();
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: (k) => { store.set(k, null); } }, configurable: true });
  const at = { in: !out };
  if (out) store.set("cpl_team_pass", null);
  w.CPL_SESSION = { get: () => (at.in ? s : null), isFresh: () => at.in, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k", Authorization: "Bearer k" }, x || {}) };
  const answer = (ok, body) => Promise.resolve({ ok, status: ok ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(body), json: () => Promise.resolve(JSON.parse(body)) });
  w.fetch = (url) => {
    const u = decodeURIComponent(String(url)), f = u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0];
    seen.push(f);
    if (/supabase\.co/.test(u)) return answer(true, "[]");
    return !down.has(f) && fs.existsSync(f) ? answer(true, fs.readFileSync(f, "utf8")) : answer(false, "{}");
  };
  SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
  /* commons_refresh.js, as the lists use it: a press runs the read it was given. */
  w.CPL_COMMONS_REFRESH = { mount: (btn, line, o) => { btn.addEventListener("click", () => o.overlays()); return Promise.resolve(); } };
  const $ = (q) => w.document.querySelector(q), $$ = (q) => Array.from(w.document.querySelectorAll(q));
  const go = async (to) => { w.location.hash = "#commons/lists/" + to; await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), to); await settle(); };
  const signIn = async () => { at.in = true; w.dispatchEvent(new w.Event("cpl-session-changed")); await settle(); };
  return { w, $, go, down, signIn, reads: () => seen.filter((f) => f.indexOf(DIR) === 0), address: () => w.CPL_CANONICAL_LISTS.address(), box: () => $("[data-code-courses]"), lines: () => $$("[data-code-courses] p"),
    open: (x) => go("local_codes/at/" + x.slug + "/" + x.code), count: () => (/of ([\d,]+) loaded/.exec(txt($(".ccol-note"))) || [])[1] };
}

/* An address is decoded part by part before a list gets it (arrival in cpl_session.js), so the codes below are plain. */
(async function () {
  const p = mount();
  await p.go("subjects");
  check("(F) ⭐ another list reads no course file", !p.reads().length, p.reads().join());
  const math = pick((c, L) => c === "MATH" && L.length > 5 && L.length <= 40) || pick((c, L) => L.length > 5 && L.length <= 40);
  await p.open(math);
  check("(A) ⭐ a code's own address shows that code alone, with its details open", p.count() === "1" && !!p.box() && txt(p.$("#commons-root")).indexOf(math.college) >= 0, p.count() + " " + !!p.box());
  check("(A) ⭐ and reports itself", p.address() === "commons/lists/local_codes/at/" + math.slug + "/" + encodeURIComponent(math.code), p.address());
  check("(C) ⭐ its details list every course the college files under it, in the file's order",
    p.lines().length === math.list.length && p.lines().every((e, i) => txt(e).indexOf(math.code + " " + math.list[i][math.at.number] + " ") === 0), p.lines().length + " of " + math.list.length);
  const said = (x) => x.list.map((c) => x.code + " " + c[x.at.number] + " " + c[x.at.title] + (/^[NE]$/.test(c[x.at.band]) ? ", noncredit" : "") + (c[x.at.cid] ? ", C-ID " + c[x.at.cid] : "") + (c[x.at.ccn] ? ", common course number " + c[x.at.ccn] : ""));
  const reads = (x) => p.lines().length === x.list.length && p.lines().every((e, i) => txt(e) === said(x)[i].replace(/\s+/g, " ").trim());
  const official = pick((c, L, at) => L.length <= 40 && L.some((r) => r[at.cid]) && L.some((r) => r[at.ccn])), nc = pick((c, L, at) => L.length > 1 && L.length <= 40 && L.some((r) => r[at.band] === "N") && L.some((r) => r[at.band] === "C"));
  await p.open(official);
  check("(C) ⭐ a line gives the course's C-ID and common course number where it has one: " + official.code + ", " + official.college, reads(official), txt(p.lines()[0]));
  await p.open(nc);
  check("(C) ⭐ and says which courses are noncredit: " + nc.code + ", " + nc.college, reads(nc) && /, noncredit/.test(txt(p.box())), txt(p.lines()[0]));
  const old = nc.list.map((c) => c[nc.at.mid]).filter(Boolean);
  check("(C) ⭐ no M-ID from before the re-mints is shown, and no link leads nowhere", old.length > 0 && !old.some((m) => txt(p.box()).indexOf(m) >= 0) && !p.box().querySelector("a"), old[0]);
  for (const [mark, name] of [[" ", "a space"], ["/", "a slash"], ["&", "an ampersand"], [".", "a period"], ["(", "a parenthesis"]]) {
    const x = pick((c, L) => c.indexOf(mark) >= 0 && L.length > 0 && L.length <= 40);
    await p.open(x);
    check("(B) ⭐ a code with " + name + " opens: " + x.code + ", " + x.college, p.count() === "1" && p.lines().length === x.list.length, p.count() + " row, " + p.lines().length + " of " + x.list.length + " courses");
  }
  const big = pick((c, L) => L.length > 40);
  await p.open(big);
  const more = p.$("#ccol-code-all");
  check("(D) ⭐ over 40 courses it shows 40 and says how many there are", p.lines().length === 40 && txt(more) === "Show all " + big.list.length + " courses", p.lines().length + " | " + txt(more));
  if (more) { more.click(); await settle(); }
  check("(D) ⭐ a press shows them all, and the button goes", p.lines().length === big.list.length && !p.$("#ccol-code-all"), p.lines().length + " of " + big.list.length);
  const none = pick((c, L) => !L.length);
  await p.open(none);
  check("(E) ⭐ a code with no course on file says so", txt(p.box()) === "No course list is on file for this code.", none.code + ": " + txt(p.box()));
  const n = p.reads().length;
  await p.open(math); await p.open(big);
  check("(F) ⭐ a college's course file is read once", p.reads().length === n && new Set(p.reads()).size === n, p.reads().length + " reads, " + new Set(p.reads()).size + " files");
  const q = mount(), file = DIR + math.slug + ".json";
  q.down.add(file);
  await q.open(math);
  check("(E) ⭐ a file that cannot be read says so, never that there are no courses", txt(q.box()) === "The course list could not be read. Press Refresh to try again.", txt(q.box()));
  q.down.clear();
  if (q.$("#ccol-refresh")) q.$("#ccol-refresh").click();
  await settle(); await settle();
  check("(E) ⭐ and Refresh reads it again", q.lines().length === math.list.length, q.lines().length + " | " + txt(q.box()).slice(0, 80));
  const I = {}; T.columns.forEach((c, i) => { I[c] = i; });
  const only = T.colleges.map((x) => { const r = x.rows.filter((y) => y[I.side] === "catalog" && y[I.catalog_courses] > 0 && /^https?:/.test(y[I.address] || ""))[0]; return r && { slug: x.slug, college: x.college, code: r[CODE], n: r[I.catalog_courses], at: r[I.address] }; }).filter(Boolean)[0];
  await p.open(only);
  const cells = Array.from(p.$(".ccol-table tbody tr").children).map(txt), link = p.$('#ccol-panel a[href="' + only.at + '"]') || p.$('a[href="' + only.at + '"]');
  check("(H) ⭐ a code only the catalog prints counts the catalog's courses, never 0: " + only.code + ", " + only.college, cells[cells.length - 1] === String(only.n), cells.join(" | "));
  check("(H) ⭐ the link to its catalog page shows the site, and its spoken name starts with it", !!link && txt(link) === new URL(only.at).hostname.replace(/^www\./, "") && link.getAttribute("aria-label").indexOf(txt(link)) === 0, link && txt(link));
  for (const code of ["MATH", "A S L"]) {
    const x = pick((c, L) => c === code && L.length > 0 && L.length <= 40) || math, o = mount(true);
    await o.open(x);
    const shut = !o.box();
    await o.signIn();
    check("(G) ⭐ signing in at " + x.code + ", " + x.college + ", opens that code", shut && o.count() === "1" && o.lines().length === x.list.length, shut + " " + o.count() + " row, " + o.lines().length + " courses");
  }
  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")));
  console.log(results.length - bad.length + "/" + results.length + " checks passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
