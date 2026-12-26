// What the Minimum Qualifications handbook says of a common subject, and the noncredit subject titles (College Collections; retirement plan, item 14, part 3).
//   (A) every common subject shows its own discipline's lines from kb/status/mq_view.json: the degree, the Title 5 rule and section, the state
//       noncredit categories and what to look at, and a license or certificate by its name;
//   (B) a discipline the handbook prints under another name, or under two, says so;
//   (C) each filter's number is the file's own count, and the list shows exactly those subjects;
//   (D) every noncredit title is one row, with its common subject or None yet, and each filter's number is the file's;
//   (E) a common subject leads to its noncredit titles and says how many, the list shows exactly those, and a subject with none offers no link;
//   (F) no internal word reaches the page: no slug, no provision's key, no note on how a code was set;
//   (G) without the handbook file the list still opens, with nothing made up.
//   Run: node tests/cc_subject_handbook.test.js
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
process.chdir(path.join(__dirname, ".."));
const results = [], check = (n, c, why) => results.push([n, !!c, why]);
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim(), num = (n) => n.toLocaleString("en-US");
const settle = async () => { for (let i = 0; i < 60; i++) await new Promise((r) => setTimeout(r, 0)); };
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const page = fs.readFileSync("commons_canonical_lists.js", "utf8"), hook = page.replace("    cleanDetail: cleanDetail,", "    cleanDetail: cleanDetail, _rows: function (k) { return bagFor(k).rows; },");
check("(0) the test can read the page's rows", hook !== page);
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_save.js"].map((f) => fs.readFileSync(f, "utf8")).concat(hook);
const MQ = "kb/status/mq_view.json", NCT = "kb/status/noncredit_subject_titles.json", SMALL = "kb/status/commons_filters.json", F = {};
const made = path.join(require("os").tmpdir(), "commons_filters_h" + process.pid + ".json");
require("child_process").execFileSync("python3", ["kb/_build_commons_filters.py", "--out", made], { stdio: ["ignore", "ignore", "inherit"] });
F[SMALL] = read(made); F[MQ] = read(MQ); F[NCT] = read(NCT);
const H = F[MQ], T = F[NCT].titles, ours = read("kb/discipline_canonical_subj4.json").disciplines, names = Object.keys(ours);
/* The handbook's own row for each of our subjects, found here without the page's help: the one under our name, or the only one. */
const all = {}; H.rows.forEach((r) => (all[r.code] = all[r.code] || []).push(r));
const own = {}; names.forEach((n) => { const L = all[ours[n].canonical_subj4] || []; const mine = L.length > 1 ? L.filter((r) => r.name === r.our_name)[0] : L[0]; own[n] = mine && Object.assign({}, mine, { types: Array.from(new Set(mine.types.concat(...L.map((r) => r.types || [])))) }); });

function mount(tail, gone) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/" + tail, runScripts: "dangerously" }), w = dom.window, store = { cpl_team_pass: "phrase" };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const s = { email: "reviewer@example.org", access_token: "t" };
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({}, x || {}) };
  const answer = (ok, body) => Promise.resolve({ ok, status: ok ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body) });
  w.fetch = (url) => {
    const u = decodeURIComponent(String(url)), f = u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0];
    return f === gone ? answer(false, "") : /supabase\.co/.test(u) ? answer(true, []) : F[f] ? answer(true, F[f]) : fs.existsSync(f) ? answer(true, fs.readFileSync(f, "utf8")) : answer(false, "");
  };
  SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
  const d = w.document, $ = (q) => d.querySelector(q), $$ = (q) => Array.from(d.querySelectorAll(q));
  return { w, $, $$, rows: (k) => w.CPL_CANONICAL_LISTS._rows(k), all: () => txt($("#commons-root")), note: () => txt($(".ccol-note")), hash: () => w.location.hash,
    go: async (to) => { w.location.hash = "#commons/lists/" + to; await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), to); await settle(); },
    press: async (b) => { if (b) { b.click(); await settle(); } }, pick: (words) => $$("#ccol-panel .ccol-tools button").filter((b) => txt(b).indexOf(words + " (") === 0)[0],
    said: (label) => { const dt = $$(".ccol-dt").filter((e) => txt(e) === label)[0]; return dt ? txt(dt.nextElementSibling) : ""; } };
}
const value = (r, label) => ((r.fields || []).filter((f) => f.label === label)[0] || {}).value || "";

(async function () {
  const p = mount("subjects"); await p.go("subjects");
  const rows = p.rows("subjects"), by = {}; rows.forEach((r) => { by[r.title] = r; });
  /* (A) */
  check("(A) ⭐ every common subject finds its discipline in the handbook", rows.length === names.length && names.every((n) => by[n] && own[n] && by[n].mq && by[n].mq.name === own[n].name), names.filter((n) => !by[n] || !own[n] || by[n].mq.name !== own[n].name).slice(0, 4).join("; "));
  const off = (label, want) => names.filter((n) => value(by[n], label) !== want(own[n])).map((n) => n + ": " + value(by[n], label) + " / " + want(own[n])).slice(0, 2).join(" || ");
  let bad1 = names.filter((n) => own[n].types.some((t) => value(by[n], "Degree the handbook asks for").indexOf(H.types[t]) < 0) || !own[n].types.length);
  check("(A) ⭐ and says what degree it asks for, each list that names it", !bad1.length, bad1.slice(0, 3).join("; "));
  bad1 = off("State noncredit categories", (r) => (r.noncredit_categories || []).join(", ")); check("(A) and its state noncredit categories", !bad1, bad1);
  bad1 = off("To look at", (r) => (r.gaps || []).join(" ").trim()); check("(A) ⭐ and what to look at, in the file's words", !bad1 && names.some((n) => own[n].gaps.length), bad1);
  bad1 = off("What the handbook includes", (r) => r.areas || ""); check("(A) and the areas it includes", !bad1, bad1);
  const ruled = names.filter((n) => own[n].provisions.length);
  check("(A) ⭐ a rule of Title 5 shows on the subjects it bears on, and on no other", ruled.length > 20 && names.every((n) => !!value(by[n], "Title 5 rule") === (own[n].provisions.length > 0)), names.filter((n) => !!value(by[n], "Title 5 rule") !== own[n].provisions.length > 0).slice(0, 4).join("; "));
  check("(A) ⭐ its section is the row's own", names.every((n) => !own[n].cite || value(by[n], "Title 5 section") === own[n].cite) && names.filter((n) => own[n].cite).length > 20);
  const lic = names.filter((n) => own[n].provisions.some((k) => /license|credential/.test(k)));
  check("(A) ⭐ a license or a certificate is named", lic.length >= 4 && lic.every((n) => own[n].provisions.every((k) => { const d = H.provisions[k].disciplines[own[n].name]; return !d || /^53/.test(d) || value(by[n], "Title 5 rule").indexOf(d) > 0; })), lic.map((n) => value(by[n], "Title 5 rule")).join(" | ").slice(0, 200));
  check("(A) and a section is said once, on its own line", rows.every((r) => !/53\d{3}/.test(value(r, "Title 5 rule"))), rows.map((r) => value(r, "Title 5 rule")).filter((v) => /53\d{3}/.test(v))[0]);
  /* (B) */
  const twice = names.filter((n) => all[ours[n].canonical_subj4].length > 1), renamed = names.filter((n) => own[n].name !== n);
  check("(B) ⭐ a second or another name in the handbook shows", twice.concat(renamed).length > 4 && twice.concat(renamed).every((n) => all[ours[n].canonical_subj4].every((r) => r.name === n || value(by[n], "Name in the handbook").indexOf(r.name) >= 0)), twice.join("; "));
  check("(B) and a subject printed under its own name alone has no such line", names.every((n) => twice.includes(n) || renamed.includes(n) || value(by[n], "Name in the handbook") === ""));
  /* (C) */
  const type = (t) => (n) => own[n].types.includes(t);
  for (const [id, label, is] of [["look", "To look at", (n) => own[n].gaps.length > 0], ["masters", "Master’s degree", type("masters")], ["specific", "A specific degree", type("specific")], ["anydegree", "Any degree", type("any")], ["noncredit", "Noncredit", (n) => own[n].noncredit]]) {
    const want = names.filter(is).length; await p.go("subjects/" + id);
    check("(C) ⭐ " + label + " counts and shows " + want, want > 0 && want < names.length && txt(p.pick(label)) === label + " (" + want + ")" && new RegExp("of " + want + " loaded").test(p.note()) && p.hash() === "#commons/lists/subjects/" + id, txt(p.pick(label)) + " " + p.note());
  }
  /* (E) */
  const per = {}; T.forEach((t) => { if (t.common_code) per[t.common_code] = (per[t.common_code] || 0) + 1; });
  check("(E) ⭐ the small file counts the titles under each common subject", JSON.stringify(Object.entries(F[SMALL].subjects.noncredit_titles).sort()) === JSON.stringify(Object.entries(per).sort()));
  const code = Object.keys(per).sort((a, b) => per[b] - per[a])[0], name = names.filter((n) => ours[n].canonical_subj4 === code)[0];
  await p.go("subjects/" + name.split(/[^A-Za-z]/)[0]); await p.press(p.$$(".ccol-table tbody .ccol-item-btn").filter((b) => txt(b).indexOf(name) === 0)[0]);
  const link = p.$("#ccol-subject-noncredit");
  check("(E) ⭐ a common subject's details lead to its noncredit titles, and say how many", link && link.getAttribute("href") === "#commons/lists/noncredit_titles/under/" + code && new RegExp("under " + code + " \\(" + per[code] + "\\)$").test(txt(link)), name + ": " + txt(link));
  await p.go("noncredit_titles/under/" + code);
  check("(E) ⭐ and the list shows exactly those", new RegExp("of " + per[code] + " loaded").test(p.note()) && p.$$(".ccol-table tbody tr").every((tr) => txt(tr).indexOf(code + " ") > 0) && p.$$(".ccol-table tbody tr").length === Math.min(40, per[code]) && new RegExp("^Under " + code + " ").test(txt(p.$$('#ccol-panel .ccol-tools [aria-pressed="true"]').pop())), p.note());
  const kin = () => p.$$("a.ccol-ai-go").map((a) => a.getAttribute("href")).filter((h) => /^#commons\/lists\/noncredit_titles\/under\//.test(h)).join();
  await p.press(p.$(".ccol-table tbody .ccol-item-btn")); const sib = kin();
  await p.go("noncredit_titles/none"); await p.press(p.$(".ccol-table tbody .ccol-item-btn"));
  check("(E) ⭐ a noncredit title's details lead to its sibling titles, and a title with no common subject has no such link", sib === "#commons/lists/noncredit_titles/under/" + code && /None yet/.test(txt(p.$(".ccol-table tbody tr"))) && kin() === "", sib + " | " + kin());
  await p.go("subjects/Accounting"); await p.press(p.$(".ccol-table tbody .ccol-item-btn"));
  check("(E) a subject with none offers no link", !per.ACCT && !p.$("#ccol-subject-noncredit") && /Certified Public Accountant/.test(p.said("Title 5 rule")), p.said("Title 5 rule"));
  /* (D) */
  await p.go("noncredit_titles"); const L = p.rows("noncredit_titles");
  check("(D) ⭐ every noncredit title is one row", L.length === T.length && T.length > 100 && T.every((t) => L.filter((r) => r.title === t.title).length === 1), L.length + " of " + T.length);
  check("(D) ⭐ each with its common subject, or None yet", T.every((t) => { const r = L.filter((x) => x.title === t.title)[0]; return t.common_code ? r.stands.indexOf(t.common_code + " ") === 0 && r.common === t.common_code : r.stands === "None yet"; }));
  for (const [label, n] of [["No common subject", T.filter((t) => !t.common_code).length], ["Printed by more than one program", T.filter((t) => t.programs > 1).length], ["All noncredit titles", T.length]]) check("(D) ⭐ " + label + " reads " + n, n > 0 && txt(p.pick(label)) === label + " (" + n + ")", txt(p.pick(label)));
  const slugs = [...new Set(T.flatMap((t) => t.members.map((m) => m.college)))];
  check("(D) where a title is printed names each program and its heading", T.every((t) => { const v = value(L.filter((r) => r.title === t.title)[0], "Where it is printed"); return t.members.every((m) => v.indexOf(m.heading) >= 0 && v.indexOf(m.code) >= 0); }));
  const cols = p.$$(".ccol-table thead th").map(txt).join("|");
  check("(D) it saves nothing and shows its columns", !p.$("#commons-root .ccol-curate") && /Common subject/.test(cols) && /Programs/.test(cols), cols);
  /* (F) */
  const words = rows.concat(L).flatMap((r) => r.fields.map((f) => f.value).concat(r.title, r.stands || "")).join("\n");
  const HAND = ["Name in the handbook", "What the handbook includes", "Degree the handbook asks for", "Title 5 rule", "Title 5 section", "State noncredit categories", "To look at"], hand = rows.flatMap((r) => r.fields.filter((f) => HAND.includes(f.label)).map((f) => f.value)).join("\n");
  check("(F) ⭐ no slug, no key and no undefined", !slugs.some((s) => words.indexOf(s) >= 0) && !/_53\d{3}|credential_required|\bundefined\b|\bnull\b|\[object/.test(words));
  check("(F) ⭐ the handbook's lines name no session, no pull request and no person", !/COBIx|\bSam\b|\bSky\b|\bS\d{3,4}\b|#\d{3,5}|20\d\d-\d\d-\d\d/.test(hand), (hand.match(/.{0,50}(?:COBIx|\bSam\b|\bSky\b|\bS\d{3,4}\b|#\d{3,5}|20\d\d-\d\d-\d\d).{0,30}/) || [""])[0]);
  /* (G) */
  const q = mount("subjects", MQ); await q.go("subjects");
  check("(G) ⭐ without the handbook file the list still opens, with nothing made up", q.rows("subjects").length === names.length && q.rows("subjects").every((r) => !HAND.some((h) => value(r, h))) && /^(To look at \(0\))?$/.test(txt(q.pick("To look at"))), q.rows("subjects").length + " " + txt(q.pick("To look at")));

  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")));
  console.log(results.length - bad.length + "/" + results.length + " checks passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
