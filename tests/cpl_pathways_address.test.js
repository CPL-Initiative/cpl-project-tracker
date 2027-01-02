// CPL Pathways: every view has an address (2026-11-04, "make that fix on all COBI views").
//
// A magic sign-in link opens a new browser tab, so only the address survives. The tab reads an address as a visit starts,
// names the view on screen as the reader moves, and reports it:
//   #cpl-pathways, the front page; /guide; /programs[/<filter>], /credentials, /colleges, the whole state's lists;
//   /search/<words>, a search, and /search/<words>/programs or /credentials, its lists; /college/<name>, the college's
//   page, and /college/<name>[any of those, or /pathway/<id> | /record/<control number> | /none][/term][/public][/curate]
//   [/mine], as the college's own staff read it, or its occupations /occupations[/<next step>]; a stop with no record of
//   its own adds its word (/before, /apprenticeship, /bachelor, /career), a course of the program /course/<code>, Get
//   credit /credit after either, the list to take along /list, and, after a course, Request Adopt /adopt, with what
//   follows a request /sent
// A search and a college have pages of their own (Sam, 2026-12-27, on the mock), each with its List one press away. A
// pathway open at a college adds its own part, and one named alone moves the College select to its college. /none is read
// as the college's page.
//
// WHAT THIS GUARDS:
//   (1) each part opens its view: a college's page and its List, a featured map or baccalaureate by id, a catalog
//       record by control number, its map term by term, the student's side, one stop of its pathway, one of its courses,
//       Get credit, the list to take along, Request Adopt, the college side of the student / college toggle, a college's
//       page as its own staff read it and its occupations;
//   (2) ⭐ the provider reports what is on screen after a switch, as an address (1) opens again;
//   (3) ⭐ the bare #cpl-pathways (the side menu, every other tab's link) is the front page (Sam, 2026-12-27) and reports
//       itself; every college's programs, what it opened on before, is #cpl-pathways/programs;
//   (4) a later visit on an address that names a view opens it; the header unlock's re-fire keeps the reader's pick;
//       an unknown id changes nothing;
//   (5) nothing is written to the address, and nothing about the view is stored.
//
// Run from repo root: `npm test` (or `node tests/cpl_pathways_address.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SESSION = fs.readFileSync("cpl_session.js", "utf8");
const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const BACC = fs.readFileSync("cpl_baccalaureates_data.js", "utf8");
const MEM = fs.readFileSync("cpl_pathways_membership_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const ADOPT = fs.readFileSync("adopt_panel.js", "utf8");

// jsdom sends a list's toggle a moment after it opens. A page closed before that answers it with no address to read, and
// the run stops, so a page closes only once the toggles it has started have gone by.
const shut = (w) => new Promise((done) => setTimeout(() => { w.close(); done(); }, 20));
function page(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-pathways-root"></div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "outside-only" });
  const w = dom.window, local = {}, per = {};
  const bag = (o) => ({ getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } });
  Object.defineProperty(w, "localStorage", { value: bag(local), configurable: true });
  Object.defineProperty(w, "sessionStorage", { value: bag(per), configurable: true });
  w.eval(SESSION);
  w.eval(DATA); w.eval(ROEP); w.eval(BACC); w.eval(MEM);
  w.eval(ADOPT); w.eval(SRC);
  DRIVE.withList(w); DRIVE.withViews(w);
  w.Element.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
  w.CPL_PATHWAYS_TAB.activate();
  return { w, local, root: w.document.getElementById("cpl-pathways-root") };
}
function ask(p) { p.w.CPL_SESSION.stashReturnTab("cpl-pathways"); return (JSON.parse(p.local.cpl_sb_return_tab) || {}).tab; }
// The open pathway's own text, or "" when the List or the college prompt is on screen.
function pathText(p) { const h = p.root.querySelector(".cplpw-path"); return h ? h.textContent.slice(0, 400) : ""; }
function colOf(p) { return p.root.querySelector("select.cplpw-colsel").value; }
function change(p, s, v) { s.value = v; s.dispatchEvent(new p.w.Event("change", { bubbles: true })); }
// A program's page draws its courses once its college's pathways and certifications have been asked for.
const land = () => new Promise((go) => setTimeout(go, 30));
// A program's page: View as in the header, and the fold that holds the college's map.
function side(p, word) { return [...p.root.querySelectorAll(".cplpf-as button")].find((b) => b.textContent === word); }
function byTerm(p) { return [...p.root.querySelectorAll(".cplpy-main details")].find((d) => d.querySelector("summary").textContent === "Term-by-term map"); }
function visit(p, hash) {
  p.w.dispatchEvent(new p.w.CustomEvent("cpl-tab-activated", { detail: { tab: "exhibits" } }));
  p.w.history.replaceState(null, "", hash);
  p.w.dispatchEvent(new p.w.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-pathways" } }));
}

(async function () {
  const D = new JSDOM("", { runScripts: "outside-only" }).window;
  D.eval(DATA); D.eval(ROEP); D.eval(BACC);
  const featured = D.CPL_PATHWAYS.programs, bacc = D.CPL_BACCALAUREATES.programs, recs = D.CPL_PATHWAYS_ROEP.programs;
  const F2 = featured[1], B = bacc.find((x) => x.control && /Fullerton/.test(x.college)) || bacc[0];
  const R = recs.find((x) => x.display.map && x.display.map.status === "read");   // a program whose map, term by term, has been read

  // (3) the bare address: the front page, on every college until one is picked (Sam, 2026-11-06 and 2026-12-27)
  const bare = page("#cpl-pathways");
  check("(3) ⭐ the bare #cpl-pathways is the front page, on every college, with no pathway open",
    !!bare.root.querySelector(".cplpf-front") && bare.root.querySelector(".cplpf-door select").value === "" && pathText(bare) === "" && !bare.root.querySelector("#cplpw-list"));
  check("(3) ⭐ the bare tab reports itself", ask(bare) === "cpl-pathways", ask(bare));
  const every = page("#cpl-pathways/programs");
  check("(3) ⭐ /programs shows every college's programs and opens no pathway",
    colOf(every) === "" && pathText(every) === "" && every.root.querySelector(".cplpf-title").textContent === "Every program" && !!every.root.querySelector("#cplpw-list"));
  check("(3) ⭐ and it reports itself", ask(every) === "cpl-pathways/programs", ask(every));
  // A filter, the credentials, the colleges and a search each have one, at every college and at one.
  const LIST = "#cplpw-list", SEARCH = ".cplps", COLLEGE = ".cplpc", CREDENTIAL = ".cplpcr";
  [["programs/degree", LIST], ["credentials", LIST], ["colleges", LIST], ["search/ironworker", SEARCH], ["search/ironworker/programs", LIST], ["search/ironworker/credentials", LIST],
    ["college/Cerritos%20College", COLLEGE], ["college/Cerritos%20College/programs", LIST], ["college/Cerritos%20College/programs/cert", LIST], ["college/Cerritos%20College/search/ironworker", SEARCH],
    ["college/Cerritos%20College/search/ironworker/programs", LIST], ["college/Cerritos%20College/credentials", LIST],
    ["credential/OSHA%2030", CREDENTIAL], ["college/Cerritos%20College/credential/OSHA%2030", CREDENTIAL],
    ["credential/OSHA%2030/class/Chino%20Valley%20Adult%20School", CREDENTIAL], ["college/Cerritos%20College/credential/OSHA%2030/class/Chino%20Valley%20Adult%20School", CREDENTIAL], ["credentials/no-credit", LIST]].forEach(([v, opens]) => {
    const l = page("#cpl-pathways/" + v), on = [LIST, CREDENTIAL, SEARCH, COLLEGE].filter((x) => l.root.querySelector(x) && !(x === SEARCH && opens === CREDENTIAL));
    check("(3) ⭐ /" + v + " opens " + (opens === LIST ? "its list" : opens === SEARCH ? "the search" : opens === CREDENTIAL ? "the credential" : "the college’s page") + ", it alone, and reports itself", ask(l) === "cpl-pathways/" + v && on.join() === opens && l.w.location.hash === "#cpl-pathways/" + v, [ask(l), on, l.w.location.hash]);
    shut(l.w);   // a credential draws again once its files have answered
  });
  const open = page("#cpl-pathways/programs/conf");
  check("(3) a reviewer's filter in the address opens every program for anyone else", ask(open) === "cpl-pathways/programs", ask(open));

  // (1) + (2) a featured map by id
  const a = page("#cpl-pathways/pathway/" + F2.id);
  check("(1) /pathway/<id> opens that featured map", pathText(a).indexOf(F2.program || "") >= 0 && !!(F2.program), pathText(a));
  check("(1) and moves the College select to its college", colOf(a) === F2.college, colOf(a));
  check("(2) it reports the college and the pathway",
    ask(a) === "cpl-pathways/college/" + encodeURIComponent(F2.college) + "/pathway/" + F2.id, ask(a));
  a.root.querySelector("button.cplpw-back").dispatchEvent(new a.w.Event("click", { bubbles: true }));
  check("(2) ⭐ Back to the college reports it alone", ask(a) === "cpl-pathways/college/" + encodeURIComponent(F2.college) && pathText(a) === "", ask(a));

  // (1) a college, and the old none word
  const n = page("#cpl-pathways/college/" + encodeURIComponent(F2.college) + "/none");
  check("(1) /college/<name>/none opens the college's page with no pathway open",
    colOf(n) === F2.college && pathText(n) === "" && !!n.root.querySelector(COLLEGE));

  // (1) + (2) a catalog record, its map term by term, the student's side
  const rAt = "cpl-pathways/college/" + encodeURIComponent(R.college) + "/record/" + R.control_number;
  const r = page("#" + rAt + "/term/public");
  await land();
  check("(1) /record/<control> opens that catalog record", DRIVE.pageParts(r.root).title === R.title && !!r.root.querySelector(".cplpy-path"), DRIVE.pageParts(r.root).title);
  check("(1) /term opens its map and /public the student's side", byTerm(r) && byTerm(r).open && side(r, "Student").getAttribute("aria-pressed") === "true");
  check("(2) it reports every part", ask(r) === rAt + "/term/public", ask(r));
  byTerm(r).open = false; byTerm(r).dispatchEvent(new r.w.Event("toggle"));
  check("(2) the map closed, term drops", ask(r) === rAt + "/public", ask(r));
  side(r, "College").dispatchEvent(new r.w.Event("click", { bubbles: true }));
  check("(2) View as College, public drops", ask(r) === rAt && side(r, "College").getAttribute("aria-pressed") === "true", ask(r));

  // (1) + (2) a stop of its pathway that has no record of its own
  const iron = "cpl-pathways/college/Cerritos%20College/record/42158";
  for (const [word, heading] of [["before", "Before college"], ["apprenticeship", "Apprenticeship"], ["bachelor", "Bachelor’s degree, Field Ironworker Supervisor"], ["career", "Career"]]) {
    const st = page("#" + iron + "/" + word + "/public");
    await land();
    const pp = DRIVE.pageParts(st.root);
    check("(1) /record/<control>/" + word + " opens that stop, and the page reports it", pp.heading === heading && ask(st) === iron + "/" + word + "/public", [pp.heading, ask(st)]);
    await shut(st.w);
  }
  // (1) + (2) a course of the program, Get credit for it and for the program, and the list to take along
  for (const [words, opens] of [["/course/IWAP%2040.63", ".cplpyc-side"], ["/course/IWAP%2040.63/credit", ".cplpyc-bar"], ["/credit", ".cplpyc-bar"], ["/list", ".cplpyl"]]) for (const who of ["/public", ""]) {
    const c = page("#" + iron + words + who);
    await land();
    const on = [".cplpyc-side", ".cplpyc-bar", ".cplpyl"].filter((x) => c.root.querySelector(x));
    check("(1) ⭐ /record/<control>" + words.replace("IWAP%2040.63", "<code>") + who + " opens it alone, and the page reports it", on.join() === opens && ask(c) === iron + words + who && c.w.location.hash === "#" + iron + words + who, [on, ask(c), c.w.location.hash]);
    await shut(c.w);
  }
  // Request Adopt opens for a college and a student alike (Sam, 2026-12-28), and with nothing sent in the visit the
  // address of what follows opens the program (tests/cpl_pathways_sent.test.js holds the visit that sent one).
  for (const [words, opens, stays] of [["/course/IWAP%2040.63/adopt", ".cpladp-form", "/course/IWAP%2040.63/adopt"], ["/course/IWAP%2040.63/adopt/public", ".cpladp-form", "/course/IWAP%2040.63/adopt/public"], ["/course/IWAP%2040.63/sent", "", ""], ["/course/IWAP%2040.63/sent/public", "", "/public"]]) {
    const c = page("#" + iron + words);
    await land();
    const on = [".cpladp-form", ".cplpys"].filter((x) => c.root.querySelector(x));
    check("(1) ⭐ /record/<control>" + words.replace("IWAP%2040.63", "<code>") + (opens ? " opens Request Adopt beside the page" : " gives way to what the page can hold") + ", and the page reports it",
      on.join() === opens && ask(c) === iron + stays && c.w.location.hash === "#" + iron + stays, [on, ask(c), c.w.location.hash]);
    await shut(c.w);
  }
  const near = page("#" + iron + "/career/credit/public");
  await land();
  check("(1) and it opens over a stop with no record of its own", DRIVE.pageParts(near.root).heading === "Career" && !!near.root.querySelector(".cplpyc-bar") && ask(near) === iron + "/career/credit/public", [DRIVE.pageParts(near.root).heading, ask(near)]);
  await shut(near.w);
  const odd = page("#" + iron + "/somewhere/public");
  await land();
  check("(1) a word that names no stop opens the program", DRIVE.pageParts(odd.root).heading === "Associate degree in Field Ironworkers" && ask(odd) === iron + "/public", [DRIVE.pageParts(odd.root).heading, ask(odd)]);
  await shut(odd.w);
  const id = page("#cpl-pathways/pathway/" + featured.find((x) => x.way).id);
  await land();
  check("(1) the pathway's old address opens its degree's page, and the page names the new one",
    DRIVE.pageParts(id.root).title === "Field Ironworkers" && ask(id).indexOf(iron) === 0, [DRIVE.pageParts(id.root).title, ask(id)]);
  await shut(id.w);

  // (1) + (2) a baccalaureate with the membership view, on its college side
  const b = page("#cpl-pathways/pathway/" + B.id + "/curate");
  const box = b.root.querySelector(".cplccr");
  check("(1) /curate opens the baccalaureate on the college side of the toggle",
    box && box.classList.contains("view-college") && box.querySelectorAll(".ccr-vt")[1].getAttribute("aria-pressed") === "true");
  const bAt = "cpl-pathways/college/" + encodeURIComponent(colOf(b)) + "/pathway/" + B.id;
  check("(2) it reports cpl-pathways/college/<its college>/pathway/<id>/curate", ask(b) === bAt + "/curate", ask(b));
  box.querySelectorAll(".ccr-vt")[0].dispatchEvent(new b.w.Event("click"));
  check("(2) switched to the student side, curate drops", ask(b) === bAt, ask(b));

  // (1) + (2) a college's page as its own staff read it, and its occupations, which are theirs alone
  const mine = "cpl-pathways/college/" + encodeURIComponent(F2.college);
  const m = page("#" + mine + "/mine");
  check("(1) ⭐ /mine opens the college's page on the college's side", !!m.root.querySelector(COLLEGE) && side(m, "College").getAttribute("aria-pressed") === "true");
  check("(2) it reports the college and mine", ask(m) === mine + "/mine", ask(m));
  side(m, "Student").dispatchEvent(new m.w.Event("click", { bubbles: true }));
  check("(2) ⭐ View as Student, mine drops", ask(m) === mine && side(m, "Student").getAttribute("aria-pressed") === "true", ask(m));
  side(m, "College").dispatchEvent(new m.w.Event("click", { bubbles: true }));
  check("(2) and View as College brings it back", ask(m) === mine + "/mine", ask(m));
  for (const words of ["/occupations", "/occupations/adopt-now"]) {
    const j = page("#" + mine + words);
    await land();
    check("(1) ⭐ /college/<name>" + words + " opens its list on the college's side, and the page reports it", !!j.root.querySelector(LIST) && side(j, "College").getAttribute("aria-pressed") === "true" && ask(j) === mine + words && j.w.location.hash === "#" + mine + words, [ask(j), j.w.location.hash]);
    await shut(j.w);
  }

  // (4) a later visit, the unlock's re-fire, an unknown id
  visit(bare, "#cpl-pathways/pathway/" + F2.id);
  check("(4) a later visit on /pathway/<id> opens it", pathText(bare).indexOf(F2.program) >= 0, pathText(bare));
  bare.root.querySelector("button.cplpw-back").dispatchEvent(new bare.w.Event("click", { bubbles: true }));
  bare.w.dispatchEvent(new bare.w.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-pathways" } }));
  check("(4) the unlock's re-fire on the same visit keeps the reader's place (the college's page)", pathText(bare) === "" && !!bare.root.querySelector(COLLEGE), pathText(bare));
  visit(bare, "#cpl-pathways");
  check("(4) ⭐ a later visit by the bare address starts fresh on the front page (Sam, 2026-12-31)", !bare.root.querySelector(COLLEGE) && !!bare.root.querySelector(".cplpf-front"), bare.w.location.hash);
  const u = page("#cpl-pathways/pathway/no-such-pathway/record/00000");
  check("(4) an unknown id opens no pathway, and shows every college", pathText(u) === "" && colOf(u) === "" && !!u.root.querySelector("#cplpw-list"), pathText(u));

  // (5) an arrival keeps the address it came by, nothing is stored
  const came = ["#cpl-pathways/pathway/" + F2.id, "#" + rAt + "/term/public", "#" + iron + "/career"], kept = [];
  for (const h of came) { const x = page(h); await land(); kept.push(x.w.location.hash); await shut(x.w); }
  check("(5) an arrival rewrites nothing in the address", kept.join() === came.join(), kept);
  check("(5) nothing about the view is stored",
    [a, r, b, m].every((p) => !Object.keys(p.local).some((k) => k !== "cpl_sb_return_tab" && /path|view|college|record/i.test(k))));

  // (6) the address bar names the view on screen (2026-12-27), so a pathway can be shared by copying it
  const Dr = DRIVE, tick = () => new Promise((go) => setTimeout(go, 5)), s = page("#cpl-pathways");
  s.root.querySelector(".cplpf-side").click(); await tick();
  [...s.root.querySelectorAll("button")].find((b) => b.textContent === "Search").click(); await tick();
  check("⭐ (6) Search, with nothing typed, is a step with its address", s.w.location.hash === "#cpl-pathways/programs", s.w.location.hash);
  const steps0 = s.w.history.length, at = () => s.w.location.hash;
  const college = [...Dr.colSelect(s.root).options].map((o) => o.value).find((c) => c === "Cerritos College");
  Dr.chooseCollege(s.w, s.root, college); await land();
  check("⭐ (6) a college chosen is a step with its address", at() === "#cpl-pathways/college/Cerritos%20College" && s.w.history.length === steps0 + 1, at());
  const rows = () => [...s.root.querySelectorAll(".cplpc .cplps-t")];
  (rows().find((b) => /Field Ironworkers/.test(b.textContent)) || rows()[0]).click(); await tick();
  const opened = at();
  // A program opens on the side View as names, a student's until a reader says otherwise (Sam's mock, 2026-12-27).
  check("⭐ (6) a pathway opened is a step with its address, on the student's side", /^#cpl-pathways\/college\/Cerritos%20College\/record\/[^/]+\/public$/.test(opened) && s.w.history.length === steps0 + 2, opened);
  side(s, "College").dispatchEvent(new s.w.Event("click", { bubbles: true })); await tick();
  check("(6) a change of viewer rewrites the step in hand", at() === opened.replace(/\/public$/, "") && s.w.history.length === steps0 + 2, at());
  Dr.back(s.w, s.root); await tick();
  check("⭐ (6) the college on the trail names its page again, on the side last chosen", at() === "#cpl-pathways/college/Cerritos%20College/mine", at());
  // The bare address is the front page's alone (Sam, 2026-12-27), so the browser's Back to it, and the side menu's press
  // on the open tab, both show it. tabs.js announces each as an activation of the tab.
  const says = () => s.w.dispatchEvent(new s.w.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-pathways" } })), front = () => !!s.root.querySelector(".cplpf-front") && !Dr.colSelect(s.root);
  s.w.addEventListener("hashchange", says);
  const wait = () => new Promise((go) => setTimeout(go, 40)); let walked = 0;
  // A step of the history lands when it lands: on a busy machine one wait is too short, and a second Back would walk too far.
  const lands = async (ok) => { for (let i = 0; i < 60 && !ok(); i++) await wait(); };
  while (!front() && walked++ < 6) { const was = at(); s.w.history.back(); await lands(() => at() !== was); await wait(); }
  check("⭐ (6) the browser's Back, step by step, ends on the front page", front() && at() === "#cpl-pathways", at());
  s.w.history.forward(); await lands(() => at() === "#cpl-pathways/programs" && Dr.colSelect(s.root));
  check("(6) and Forward to the list it was left for", at() === "#cpl-pathways/programs" && Dr.colSelect(s.root) && Dr.colSelect(s.root).value === "", at());
  s.w.location.hash = "#cpl-pathways"; says(); await lands(() => front() && at() === "#cpl-pathways");
  check("⭐ (6) the side menu's press on the open tab opens the front page", front() && at() === "#cpl-pathways", at());
  check("(6) and nothing is stored", !Object.keys(s.local).some((k) => k !== "cpl_sb_return_tab" && /path|view|college|record/i.test(k)));

  for (const p of [bare, every, open, a, n, r, b, m, u, s]) await shut(p.w);
  let pass = 0;
  for (const [nm, ok, why] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + nm + (!ok && why ? "  — " + why : "")); if (ok) pass++; }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
