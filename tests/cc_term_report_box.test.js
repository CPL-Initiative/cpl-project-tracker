// A term report can be handed over from College Collections: the box stands in AI Assist's Work it here panel for that job
// (Sam, 2026-11-20: "give us a widget to upload cors, include them on the lists").
//
// WHAT THIS GUARDS: the box stood only on the old front page's Courses data card, so when College Collections took that
// page's place (#5496) nobody could hand over a term report, and no test said so. Here the job on the committed Priority
// List must hold a file box for a reviewer, a way to sign in for a visitor, and what has been handed over for both; a
// repaint must keep the words a person has started; and a box that cannot load must say so and be asked for again.
// Run from repo root: node tests/cc_term_report_box.test.js
const fs = require("fs"), { JSDOM } = require("jsdom");
const results = [], check = (n, c, seen) => results.push([n, !!c, seen]);
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim(), read = (f) => fs.readFileSync(f, "utf8");
const settle = () => new Promise((r) => setTimeout(r, 25));
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_canonical_lists.js"].map(read), HAND = read("commons_handover.js");
const REAL = JSON.parse(read("kb/status/priority_items.json")), REVIEWER = { email: "reviewer@example.org", access_token: "tok", expires_at: 4102444800 };
/* The job as the committed file holds it; once every term is in, the file drops it, so its shape is kept here. */
const TERMS = REAL.items.filter((i) => i.id === "terms")[0] || { id: "terms", name: "Term reports: Spring 2026", card: "courses-data", pillar: "Collect", list: "sam", list_n: 5, metric: "1 term wanted", n: 1, to: "#commons/jobs/terms" };
const OTHER = REAL.items.filter((i) => i.id !== "terms" && i.list === "sam")[0];

function mount(opts) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/courses/job/terms", runScripts: "dangerously" });
  const w = dom.window, d = w.document, o = { cpl_team_pass: "phrase" }, asked = [], put = (s) => { const t = d.createElement("script"); t.textContent = s; d.body.appendChild(t); };
  let who = opts.signedIn ? REVIEWER : null, broken = !!opts.broken;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }, configurable: true });
  w.CPL_SESSION = { get: () => who, isFresh: () => true, ensureFresh: () => Promise.resolve(who), authHeaders: (x) => Object.assign({ apikey: "anon" }, x || {}) };
  w.CPL_TABS = { loadScript: (src, name, done) => { asked.push(src); if (src === "commons_handover.js" && !broken && !w.CPL_HANDOVER) put(HAND); setTimeout(done, 0); } };
  const ok = (j) => Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, text: () => Promise.resolve(JSON.stringify(j)), json: () => Promise.resolve(JSON.parse(JSON.stringify(j))) });
  w.fetch = (url) => {
    const p = String(url).replace("https://example.org/", "").split("?")[0];
    if (/rpc\/commons_handover_summary/.test(p)) return ok(opts.handed || []);
    if (p === "kb/status/priority_items.json") return ok(Object.assign({}, REAL, { items: [TERMS, OTHER] }));
    if (p === "kb/reference/cobi_area_bots.json") return ok(JSON.parse(read(p)));
    if (/supabase\.co/.test(p)) return ok([]);
    return Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, text: () => Promise.resolve(""), json: () => Promise.reject(new Error("404")) });
  };
  SRC.forEach(put);
  const hand = () => d.getElementById("ccol-hand-terms");
  return { w, d, asked, hand, box: () => hand() && hand().querySelector('[data-handover="term_reports"][data-subject="dataset"]'), sign: (s) => { who = s; }, mend: () => { broken = false; },
    go: async (tab) => { await w.CPL_CANONICAL_LISTS.boot(d.getElementById("commons-root"), tab); for (let i = 0; i < 12; i++) await settle(); } };
}

(async () => {
  const HELD = [{ subject_kind: "dataset", dataset: "term_reports", kind: "file", status: "received", n: 2 }, { subject_kind: "college", dataset: "catalog", college: "Example College", kind: "link", status: "received", n: 9 }];
  const r = mount({ signedIn: true, handed: HELD }); await r.go("courses/job/terms");
  const desk = r.d.getElementById("ccol-ai");
  check("the job opens beside its list", desk && desk.getAttribute("data-job") === "terms" && txt(desk).includes(TERMS.name), txt(desk).slice(0, 160));
  check("\u2b50 a reviewer has one file box for term reports in the job's panel", r.box() && r.box().querySelectorAll('input[type="file"]').length === 1 && r.d.getElementById("ccol-ai").contains(r.hand()), txt(r.hand()).slice(0, 200));
  check("the box is named as the old page named it", /^Hand over a term report/.test(txt(r.hand())));
  check("\u2b50 what is handed over is said there, term reports only", /^Handed over: 2 files /.test(txt(r.hand().querySelector("[data-standing]"))) && !r.hand().querySelector("[data-standing]").hidden, txt(r.hand().querySelector("[data-standing]")));

  const words = r.hand().querySelector("textarea"), first = r.box();
  words.value = "Spring 2026 is with the registrar";
  r.d.getElementById("ccol-ai-back").click(); await r.go("courses");
  const away = !r.hand(); await r.go("courses/job/terms");
  check("\u2b50 the words a person has started are there after they leave the job and come back", away && r.box() === first && r.hand().querySelector("textarea").value === "Spring 2026 is with the registrar");
  check("the module is asked for once", r.asked.filter((x) => x === "commons_handover.js").length === 1, r.asked);

  const v = mount({ handed: HELD }); await v.go("courses/job/terms");
  check("\u2b50 a visitor is told to sign in, and has no file box", /Sign in as a reviewer to hand over a file/.test(txt(v.hand())) && !v.hand().querySelector('input[type="file"]'), txt(v.hand()).slice(0, 200));
  check("a visitor sees what is handed over too", /^Handed over: 2 files /.test(txt(v.hand().querySelector("[data-standing]"))));
  v.sign(REVIEWER); await v.go("courses/job/terms");
  check("a sign-in brings the reviewer's box", v.hand() && v.hand().querySelectorAll('input[type="file"]').length === 1);

  const e = mount({ signedIn: true }); await e.go("courses/job/terms");
  check("with nothing handed over the line stays away", e.hand().querySelector("[data-standing]").hidden && !txt(e.hand().querySelector("[data-standing]")));

  const x = mount({ signedIn: true, broken: true }); await x.go("courses/job/terms");
  check("a box that cannot load says so", /The hand-over box could not be loaded\. Reload the page to try again\./.test(txt(x.hand())), txt(x.hand()));
  x.mend(); await x.go("courses/job/terms");
  check("and is asked for again at the next look", !!x.box());

  const n = mount({ signedIn: true }); await n.go("assist");
  await n.go(n.d.querySelector('#ccol-desk a.ccol-ai-go[href$="/job/' + OTHER.id + '"]').getAttribute("href").replace("#commons/lists/", ""));
  check("a job that is not a hand-over holds no box", n.d.getElementById("ccol-ai").getAttribute("data-job") === OTHER.id && !n.d.querySelector("[data-handover]") && !n.asked.includes("commons_handover.js"), OTHER.id);

  let bad = 0;
  results.forEach((q) => { console.log((q[1] ? "PASS " : "FAIL ") + q[0] + (q[1] || q[2] == null ? "" : "  [" + JSON.stringify(q[2]).slice(0, 300) + "]")); if (!q[1]) bad++; });
  console.log(results.length - bad + "/" + results.length + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
