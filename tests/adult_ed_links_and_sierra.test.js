// Adult education and noncredit: CPL starting points. Where its links lead, and the question line (Sam, 2026-12-31: "we make
// sure credential catalog and adult ed nc have all the good features integrated and in harmony").
//
// Guards, on the page's own data and the scripts it shares with CPL Pathways and the Credential Catalog:
//   (a) a credential's CPL Pathways link opens a page there, and a group that names no certification has none;
//   (b) a school's or a college's link opens its front page there, a college the page names another way included (West Hills
//       Lemoore is Lemoore College), and one with no front page has no link;
//   (c) Faculty review stands only where no college awards CPL and the Catalog holds a comparison for faculty to review;
//   (d) a question goes to Sierra word for word and the list follows it, a follow-up in her panel too; words that name nothing
//       here leave the list as it stands, and the question leaves once a filter moves by hand;
//   (e) the addresses people hold still open: #method, #commons and #ask the notes, #credential-<id> its list;
//   (f) the thing itself leads every title and label, CPL stands where the page said credit for it, and a link that opens
//       another tab says so in its spoken name.
// The two files behind (a) are rebuilt every night, so a link that lost its page is printed, and fails once there are three.
// Run from the repo root: node tests/adult_ed_links_and_sierra.test.js
const fs = require("fs");
const path = require("path").posix;
const vm = require("vm");
const { JSDOM } = require("jsdom");

const DIR = "library/adult-ed-cpl-starting-points/", SITE = "https://cpl-initiative.github.io/cpl-project-tracker/";
const read = (f) => fs.readFileSync(f, "utf8"), json = (f) => JSON.parse(read(f));
const HTML = read(DIR + "index.html"), core = json(DIR + "caep_core.json"), D = json("library/adopt/adopt_data.json");
// EMT, which colleges award CPL for, holds a Catalog record with a comparison in the copy the page reads: it still offers no review.
core.fams.filter((f) => f.id === "emt-certification")[0].catalog = core.fams.filter((f) => f.id === "ekg-ecg-technician")[0].catalog;
const results = [];
const check = (name, ok, why) => results.push([name, !!ok, why]);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 60));

// The page, its data and its shared scripts, each found where the page asks for it. Sierra's own bar is stood in for below.
const SRCS = [...HTML.matchAll(/<script src="([^"]+)"/g)].map((m) => path.join(DIR, m[1]));
async function load(hash) {
  const dom = new JSDOM(HTML, {
    url: SITE + DIR + (hash || ""), runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(w) {
      w.fetch = (u) => { const f = path.join(DIR, String(u)), on = fs.existsSync(f); return Promise.resolve({ ok: on, json: () => Promise.resolve(!on ? null : /caep_core/.test(f) ? JSON.parse(JSON.stringify(core)) : json(f)) }); };
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = () => {};
      w.eval(read("college_short_names.js"));
    },
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  w.eval(read("resource_links.js")); w.eval(read("cpl_pathways_say.js"));
  await tick(300);
  const pick = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event("change")); };
  return { w, d, $, pick, all: (s) => [...d.querySelectorAll(s)], list: () => [...d.querySelectorAll(".qt tbody tr")].map((tr) => tr.querySelector("[data-qfam]").textContent.trim()) };
}
const at = (a) => decodeURIComponent((a.getAttribute("href").split("#cpl-pathways/")[1] || ""));

(async () => {
  // CPL Pathways' own reading of the two files: a credential's page by its name, and the front pages it draws
  const style = {}, doc = { getElementById: () => style, createElement: () => style, head: { appendChild() {} } };
  const box = { document: doc, window: { document: doc, fetch: (u) => Promise.resolve({ ok: true, json: () => Promise.resolve(json(String(u).split("?")[0])) }) } };
  vm.createContext(box);
  ["cpl_pathways_taught.js", "cpl_pathways_school.js"].forEach((f) => vm.runInContext(read(f), box));
  await box.window.CPL_PATHWAYS_TAUGHT.read();
  const T = box.window.CPL_PATHWAYS_TAUGHT.of(D), S = box.window.CPL_PATHWAYS_SCHOOL.index(T, D);
  const held = new Set(D.credentials.concat(T.asks).map((c) => c.t)), opens = (name) => held.has(name) || !!T.page(name);

  const p = await load(), { w, d, $, pick, all, list } = p;
  check("(0) every script the page loads is in the repository, the college names ahead of its own", SRCS.length === 4 && SRCS.every((f) => fs.existsSync(f)) && SRCS[0] === "college_short_names.js" && HTML.indexOf('college_short_names.js"></script>') < HTML.indexOf("function start(D)"), SRCS);

  // ── (a) each credential's page ──
  const to = {}; all(".qt tbody tr").forEach((tr) => { const a = tr.querySelector('a[href*="#cpl-pathways/credential/"]'); to[tr.querySelector("[data-qfam]").textContent.trim()] = a ? at(a).replace("credential/", "") : ""; });
  const names = core.fams.map((f) => f.name), linked = names.filter((n) => to[n]), dead = linked.filter((n) => !opens(to[n])), bare = names.filter((n) => !to[n]);
  console.log(linked.length + " of " + names.length + " credentials link to their page on CPL Pathways" + (dead.length ? "; no page there for: " + dead.join("; ") : ""));
  check("⭐ (a) a credential's link opens its page on CPL Pathways", linked.length > 50 && linked.every((n) => to[n] === n) && dead.length < 3, dead);
  check("⭐ (a) a group that names no certification has no page there, and no link", bare.length > 0 && bare.every((n) => /not named|no single/.test(n) && !opens(n)), bare);

  // ── (b) each school's front page ──
  const rec = w.cplCollegeShortRecord, front = (n, college) => S.list.filter((s) => !college === !!s.adult && (s.school === n || college && rec(n) && rec(s.school) === rec(n)))[0];
  const off = [], seen = { school: 0, college: 0, none: [] };
  const one = (n, college, a) => { const f = front(n, college); if (a ? !f || at(a) !== "schools/" + f.school : f) off.push(n + " | " + (a ? at(a) : "no link") + " | " + (f ? f.school : "no page")); if (!a) seen.none.push(n); else seen[college ? "college" : "school"]++; };
  const colleges = Object.keys(core.noncredit.colleges), nc = new Set(core.fams.flatMap((f) => f.progs.filter((x) => x[15] === "nc").map((x) => x[0])));
  [...$("site").options].map((o) => o.value).filter((n) => n && !nc.has(n)).forEach((n) => { pick("site", n); one(n, false, d.querySelector("#panels [data-front] a")); });
  pick("site", ""); w.location.hash = "#noncredit"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
  colleges.forEach((n) => { all(".nct button[data-ncc]").filter((b) => b.dataset.ncc === n)[0].click(); one(n, true, d.querySelector("#side-body a[href*='#cpl-pathways/schools/']")); });
  console.log(seen.school + " schools and " + seen.college + " colleges link to their front page; none for: " + seen.none.join(", "));
  check("⭐ (b) a school or college with a front page on CPL Pathways has the link to it, and one without has none", !off.length && seen.school > 150 && seen.college > 60, off);
  check("(b) a college this page names another way reaches its page under its own name", colleges.filter((n) => !S.by[n] && front(n, true)).length > 50, colleges.filter((n) => front(n, true)).length);
  $("side-close").click(); w.location.hash = "#adopt"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));

  // ── (c) the faculty review ──
  const rows = json("library/adopt/review_matches.json").matches, same = (s) => String(s).toLowerCase().replace(/[^a-z0-9+#]+/g, "");
  const ready = new Set(json("kb/reference/credential_engine_top50_ctids.json").credentials.filter((c) => (rows[c.ctid] || {}).skills).map((c) => same(c.name)));
  const wrong = [], offered = { "Faculty review": 0, "Request review": 0, "": 0 };
  const review = (e, id) => {
    const f = core.fams.filter((x) => x.id === id)[0], a = e.querySelector('a[href*="/library/adopt/?credential="]'), says = a ? a.firstChild.textContent : "";
    const best = f.catalog.filter((c) => ready.has(same(c[0])))[0], want = f.credit.length || !f.catalog.length ? "" : best ? "Faculty review" : "Request review";
    const q = a && new URL(a.href).searchParams, c = best || f.catalog[0];
    offered[says]++;
    if (says !== want || a && (q.get("credential") !== c[0] || q.get("issuer") !== (c[1] || ""))) wrong.push(f.name + ": " + (says || "nothing") + ", not " + (want || "nothing"));
  };
  all(".qt tbody tr").forEach((tr) => review(tr, tr.querySelector("[data-qfam]").dataset.qfam));
  for (const h of ["#browse", "#precedent", "#build", "#adopt"]) {   // the same on the cards, then back on the list
    w.location.hash = h; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    all(".cards .card").forEach((e) => review(e, e.querySelector("[data-fam]").dataset.fam));
  }
  check("⭐ (c) Faculty review stands where no college awards CPL and a comparison is ready, a request where none is, and each opens that credential in the Catalog", !wrong.length && offered["Faculty review"] > 0 && offered["Request review"] > 0 && offered[""] > offered["Faculty review"], wrong.length ? wrong : offered);

  // ── (d) the question line ──
  const toHer = [], ask = (q) => { $("ask-q").value = q; $("ask-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); };
  w.CPL_SIERRA_BAR = { ask: (q, from) => { toHer.push([q, from && from.id]); w.CPL_SIERRA_HEARD(q); } };   // her page hands each question back once
  const now = () => [$("q").value, $("site").value, $("region").value, list().length].join(" | "), whole = now(), EX = $("ask-q").placeholder;
  ask(EX); await tick();
  check("⭐ (d) the question goes to Sierra word for word, and its field is empty again", JSON.stringify(toHer) === JSON.stringify([[EX, "ask-q"]]) && $("ask-q").value === "", toHer);
  check("⭐ (d) the field's own example lists what it names: the credential, at that school", $("q").value === "EMT" && $("site").value === "Chino Valley Adult School" && list().join() === "EMT certification", now());
  check("(d) the question stands above the list with a way back", !$("asked").hidden && $("asked-q").textContent.indexOf(EX) > 0 && $("asked-clear").tagName === "BUTTON", $("asked-q").textContent);
  w.CPL_SIERRA_HEARD("I also passed CompTIA A+"); await tick();
  check("⭐ (d) a follow-up in her panel moves the list too, and is not sent to her again", $("q").value === "CompTIA A+" && list().includes("CompTIA A+") && list().length < 10 && $("site").value === "" && toHer.length === 1, now());
  const still = now();
  for (const q of ["Is financial aid available?", "Sierra, can my students get CPL?", "Hi Sierra, thank you"]) w.CPL_SIERRA_HEARD(q);
  await tick();
  check("⭐ (d) words that name nothing here leave the list, her own name among them", now() === still && /CompTIA A\+/.test($("asked-q").textContent), now());
  w.CPL_SIERRA_HEARD("I have an EMT certificate and live near West LA College"); await tick();
  check("(d) a college by its short name is a place too", $("q").value === "EMT" && $("region").value === "Los Angeles" && list().join() === "EMT certification", now());
  pick("region", "Bay Area"); await tick();
  check("(d) the question leaves once a filter moves by hand", $("asked").hidden && $("region").value === "Bay Area", now());
  w.CPL_SIERRA_HEARD(EX); await tick(); $("asked-clear").click(); await tick();
  check("(d) its Clear gives the whole list back", $("asked").hidden && now() === whole, now());

  // ── (e) the addresses people hold ──
  for (const h of ["#method", "#commons", "#ask"]) {
    const n = await load(h);
    check("(e) " + h + " opens Method and sources, under the whole list", n.$("notes").open && n.list().length === core.fams.length && /Method and sources/.test(n.d.querySelector("#notes summary").textContent), n.list().length);
    if (h !== "#ask") n.w.close();
  }
  const one1 = await load("#credential-emt-certification");
  check("(e) #credential-<id>, the way CPL Pathways links here, opens that credential's list", one1.all("#bars .bbar").length === 1 && /EMT certification/.test(one1.d.querySelector("#bars .bbar").textContent), one1.all("#bars .bbar").length);
  one1.w.close();

  // ── (f) the words ──
  const views = [], heads = new Set(), away = [];
  for (const h of ["#adopt", "#browse", "#precedent", "#build", "#noncredit"]) {
    w.location.hash = h; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    const b = d.querySelector(".card button.fig, .nct button[data-ncc], .qt [data-qlist]"); if (b) b.click();
    const r = d.querySelector("#bars .rowbtn"); if (r) r.click(); await tick(100);
    all("h1, h2, h3, label, th, summary, main button, #bars button, #side button, main a, #side a").forEach((e) => heads.add(e.textContent.trim()));
    all('main a[target="_blank"], #bars a[target="_blank"], #side a[target="_blank"]').forEach((a) => { if (!/\(opens in a new tab\)/.test(a.textContent)) away.push(a.textContent); });
    views.push(["main", "#bars", "#side"].map((s) => d.querySelector(s).textContent).join(" "));
  }
  const asks = [...heads].filter((t) => /^(How|What|When|Where|Which|Who|Whom|Whose|Why)\b/.test(t));
  check("⭐ (f) no title, label or link opens on a question word", heads.size > 80 && !asks.length, asks);
  const old = views.join(" ").match(/\b(?:gives?|giving|given|awards?|get|no) credit\b(?! courses?)|\bcredit yet\b|\bcredit status\b/gi) || [];
  check("⭐ (f) CPL stands where the page said credit for it", !old.length && /Colleges that award CPL/.test(views[0]) && /No CPL yet/.test(views[3]), old);
  check("(f) the title is the ruled one, on the page and its tab", $("pg-title").textContent.trim() === "Adult education and noncredit: CPL starting points" && d.title === $("pg-title").textContent.trim(), $("pg-title").textContent + " | " + d.title);
  check("(f) a link that opens another tab says so in its spoken name", !away.length, away);
  const nav = all('.cplh nav[aria-label="CPL pages"] .cplh-nav > li').map((li) => li.firstElementChild.textContent.trim());
  check("(f) Resource Links holds What is CPL? and Common terms", d.querySelector("[data-cplh-links]").textContent === "Resource Links" && nav.includes("What is CPL?") && nav.includes("Common terms"), nav);

  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + name + (ok ? "" : "  — " + JSON.stringify(why))); });
  console.log("\nadult_ed_links_and_sierra.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
