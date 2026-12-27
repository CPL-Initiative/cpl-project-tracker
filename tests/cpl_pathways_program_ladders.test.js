// CPL Pathways: the stack of programs at the top of a catalog record (Sam, 2026-11-27).
//
// Sam: "is it feasible to add a section ... that could expand to show a program such as the field iron worker BS that
// the AS feeds into?", then "would be nice to see a very compact set of cards in a top section of the pathway view
// showing the stackable possibilities". kb/_build_program_ladders.py files kb/status/program_ladders/<slug>.json; the
// record view reads its college's file and draws one row of cards above the requirement blocks.
//
// WHAT THIS GUARDS:
//   (a) Cerritos's A.S. 42158 shows, in stack order, the Reinforcing and Structural certificates, then the A.S. named
//       "This program" in words, then the planned B.S., and the row sits above the requirement blocks;
//   (b) each card carries a short award word, units where the record has them, and the kind in words;
//   (c) a certificate record shows its degree with the "Every course carries in" chip, and Why opens the counts in
//       place (aria-expanded);
//   (d) a card's link is the tab's own address for that program: a record by control number, the curated B.S. by its
//       featured pathway id; and that address opens the program;
//   (e) a missing ladder file, or no fetch at all, draws no section and throws nothing;
//   (f) no raw hex in the section's CSS;
//   (g) a degree that lists every course of a certificate and has room for some reads "2 of 4 courses count", never
//       "Every course carries in", from both sides, and Why says what becomes of the others (2026-12-27: Rio Hondo
//       38641 in Corrections 03239, "Plus 6 units selected from the following courses");
//   (h) a bachelor's reads "In the same field", and a shared CIP alone draws none (Foothill's Sports Medicine never
//       leads to Respiratory Care);
//   (i) where the records do not show how many courses count, the card says the courses are listed, never that they
//       carry in (Cerritos's English degree also takes "any language course other than English").
//
// Run from repo root: `npm test` (or `node tests/cpl_pathways_program_ladders.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SESSION = fs.readFileSync("cpl_session.js", "utf8");
const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const BACC = fs.readFileSync("cpl_baccalaureates_data.js", "utf8");
const MEM = fs.readFileSync("cpl_pathways_membership_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const DIR = "kb/status/program_ladders/";

// A fetch that serves the committed ladder files and refuses everything else (the table read falls back to the file).
function serve(w, missing) {
  w.fetch = function (url) {
    const u = String(url);
    if (u.indexOf(DIR) === 0 && !missing) {
      const p = path.join(DIR, u.slice(DIR.length));
      if (fs.existsSync(p)) {
        const body = JSON.parse(fs.readFileSync(p, "utf8"));
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
      }
    }
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
}
function bare(opts) {
  const dom = new JSDOM(`<body><div id="cpl-pathways-root"></div></body>`, { runScripts: "outside-only" });
  const w = dom.window;
  if (!opts || !opts.noFetch) serve(w, opts && opts.missing);
  w.eval(DATA); w.eval(ROEP); w.eval(SRC);
  w.Element.prototype.scrollIntoView = function () {};
  return w;
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 6; i++) await tick(); }
function cards(root) {
  return [...root.querySelectorAll(".cplpw-rstack li")].map((li) => ({
    title: li.querySelector(".st").textContent, award: li.querySelector(".sa").textContent,
    kind: li.querySelector(".sk").textContent, href: (li.querySelector("a.st") || {}).getAttribute ? li.querySelector("a.st").getAttribute("href") : null,
    here: li.classList.contains("here"), li
  }));
}

(async function () {
  const w = bare(), T = w.CPL_PATHWAYS_TAB, root = w.document.getElementById("cpl-pathways-root");
  const A = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158");
  T._renderRoepProgram(root, A);
  await settle();
  const c = cards(root);
  // (a) the order
  check("(a) Cerritos 42158: the Reinforcing and Structural certificates, then This program, then the B.S.",
    c.length === 4 && /Reinforcing/.test(c[0].title) && /Structural/.test(c[1].title) && c[2].here && c[2].kind === "This program"
      && c[3].title === "B.S., Field Ironworker Supervisor", JSON.stringify(c.map((x) => [x.title, x.kind])));
  check("(a) this program is named in words, never by its border alone",
    c[2] && c[2].kind === "This program" && c[2].li.getAttribute("aria-current") === "true" && !c[2].li.querySelector("a"));
  const sec = root.querySelector(".cplpw-rstack"), grid = root.querySelector(".cplpw-rgrid");
  check("(a) the row sits above the requirement blocks, under the program card",
    !!sec && !!grid && !sec.hidden && (sec.compareDocumentPosition(grid) & w.Node.DOCUMENT_POSITION_FOLLOWING)
      && sec.previousElementSibling && sec.previousElementSibling.classList.contains("cplpw-rprog"));
  // (b) the words on a card
  check("(b) the certificates read Certificate with their units, and Every course carries in",
    c[0] && c[0].award === "Certificate · 34 units" && c[0].kind === "Every course carries in" && c[1].award === "Certificate · 38 units",
    c[0] && [c[0].award, c[1].award]);
  check("(b) the A.S. reads A.S. with its units", c[2] && /^A\.S\. · 34–38 units$/.test(c[2].award), c[2] && c[2].award);
  check("(b) the B.S. reads B.S. and Planned", c[3] && c[3].award === "B.S." && c[3].kind === "Planned", c[3] && [c[3].award, c[3].kind]);
  // (d) the links
  check("(d) a certificate opens its record at its college", c[0] && c[0].href === "#cpl-pathways/college/Cerritos%20College/record/36002", c[0] && c[0].href);
  check("(d) the planned B.S. opens the featured pathway", c[3] && c[3].href === "#cpl-pathways/college/Cerritos%20College/pathway/cerritos-field-ironworker-bs", c[3] && c[3].href);
  const why = c[3] && c[3].li.querySelector("button");
  why && why.dispatchEvent(new w.Event("click", { bubbles: true }));
  check("(c) Why opens the reason in place, aria-expanded",
    !!why && why.getAttribute("aria-expanded") === "true" && !c[3].li.querySelector(".sw").hidden && /First cohort Spring 2027/.test(c[3].li.querySelector(".sw").textContent));

  // (c) a certificate record: its degree with the every-course chip
  const cert = Object.assign({}, A, { key: "cerritos_36002", control_number: "36002", title: "Apprenticeship: Field Ironworkers Reinforcing",
    award: "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units" });
  T._renderRoepProgram(root, cert);
  await settle();
  const k = cards(root);
  check("(c) a certificate shows This program, then its degree with Every course carries in",
    k.length === 2 && k[0].here && k[1].title === "Apprenticeship: Field Ironworkers" && k[1].kind === "Every course carries in"
      && k[1].href === "#cpl-pathways/college/Cerritos%20College/record/42158", JSON.stringify(k.map((x) => [x.title, x.kind, x.href])));
  const b = k[1] && k[1].li.querySelector("button");
  check("(c) Why starts closed", !!b && b.getAttribute("aria-expanded") === "false" && k[1].li.querySelector(".sw").hidden);
  b && b.dispatchEvent(new w.Event("click", { bubbles: true }));
  check("(c) and gives the shared count", /16 of this certificate’s 16 courses/.test(k[1].li.querySelector(".sw").textContent));

  // (g) and (h): any other program, by its college and control number
  const show = async (college, control, title, award) => {
    T._renderRoepProgram(root, Object.assign({}, A, { key: college + control, college, control_number: control, title, award }));
    await settle();
    return cards(root);
  };
  const press = (x) => { const y = x.li.querySelector("button"); y.dispatchEvent(new w.Event("click", { bubbles: true })); return x.li.querySelector(".sw").textContent; };
  const CERT = "Certificate of Achievement requiring 8S/12Q to fewer than 16S/24Q units";
  const rio = await show("Rio Hondo College", "38641", "Administration of Justice", CERT);
  const to = (n) => rio.find((x) => x.href && x.href.endsWith("/record/" + n)) || { kind: "no card", li: null };
  check("(g) Rio Hondo 38641: 2 of its 4 courses count in Corrections, 3 in Homeland Security, and every one carries in to the transfer degree",
    to("03239").kind === "2 of 4 courses count" && to("36957").kind === "3 of 4 courses count" && to("32591").kind === "Every course carries in",
    ["03239", "36957", "32591"].map((n) => to(n).kind));
  check("(g) Why says how many the lists have room for, and that the others may count as electives",
    to("03239").li && press(to("03239")) === "The degree’s course lists have room for 2 of the 4 courses this certificate asks for. The others may still count as electives.",
    to("03239").li && to("03239").li.querySelector(".sw").textContent);
  check("(g) one course left over reads in the singular", to("36957").li && /3 of the 4 courses this certificate asks for\. The other may still count as an elective\.$/.test(press(to("36957"))));
  const corr = await show("Rio Hondo College", "03239", "Corrections", "A.S. Degree");
  const back = corr.find((x) => x.href && x.href.endsWith("/record/38641"));
  check("(g) the degree's own page says the same of the certificate", !!back && back.kind === "2 of 4 courses count"
    && /2 of the 4 courses the certificate asks for/.test(press(back)), back && back.kind);
  const none = await show("Pasadena City College", "41120", "Business Administration - Entrepreneurship", CERT);
  const zero = none.find((x) => x.href && x.href.endsWith("/record/09356"));
  check("(g) a degree that only recommends the courses says none has a place, in words", !!zero && zero.kind === "0 of 3 courses count"
    && /room for none of the 3 courses this certificate asks for\. They may still count as electives\.$/.test(press(zero)), zero && zero.kind);
  const hindi = await show("De Anza College", "45187", "Hindi Language and Culture", CERT);
  const mand = hindi.find((x) => x.href && x.href.endsWith("/record/45128"));
  check("(g) a certificate that asks for four courses, one of them in the degree, never reads Most courses carry in", !!mand
    && mand.kind === "1 of 4 courses count" && /room for 1 of the 4 courses this certificate asks for\. The others may still count as electives\.$/.test(press(mand)), mand && mand.kind);
  const said = Object.values(JSON.parse(fs.readFileSync(DIR + "rio_hondo.json", "utf8")).programs)
    .flatMap((v) => v.leads_to.concat(v.comes_from)).filter((e) => e.asks);
  check("(g) every count in the file is below what the certificate asks for", said.length > 0 && said.every((e) => e.counts < e.asks), said.length);
  const care = await show("Crafton Hills College", "04837", "Respiratory Care", "A.S. Degree");
  const bs = care.find((x) => x.href && x.href.endsWith("/record/43313"));
  check("(h) the bachelor's stop reads In the same field", !!bs && bs.award.indexOf("B.S.") === 0 && bs.kind === "In the same field", bs && [bs.award, bs.kind]);
  check("(h) and Why names the CIP both carry", !!bs && /^Both programs carry the program CIP code 51\.09 /.test(press(bs)));
  const sport = await show("Foothill College", "09287", "Sports Medicine", "A.S. Degree");
  const breath = await show("Foothill College", "44221", "Respiratory Care", "Baccalaureate of Science (B.S.) Degree.");
  check("(h) Foothill's Sports Medicine and Respiratory Care never name each other",
    !sport.some((x) => /Respiratory/.test(x.title)) && !breath.some((x) => /Sports/.test(x.title)), [sport.map((x) => x.title), breath.map((x) => x.title)]);

  // (i) the records name every course, and do not show how many count
  const span = await show("Cerritos College", "43127", "Spanish for Non-Heritage Students", CERT);
  const engl = span.find((x) => x.href && x.href.endsWith("/record/31114"));
  check("(i) Cerritos 43127 reads Every course is listed in the English degree", !!engl && engl.kind === "Every course is listed", engl && engl.kind);
  check("(i) and Why says the records do not show how many count", !!engl && /4 of this certificate’s 4 courses are among the degree’s courses at this college\. The records on file do not show how many of them count\.$/.test(press(engl)),
    engl && engl.li.querySelector(".sw").textContent);
  const sf = await show("City College of San Francisco", "38907", "Spanish", CERT);
  const sfaa = sf.find((x) => x.href && x.href.endsWith("/record/16993"));
  check("(i) and a certificate with most of its courses in the degree reads Most courses are listed, with the count", !!sfaa
    && sfaa.kind === "Most courses are listed · 20 of 21", sfaa && sfaa.kind);

  // (e) a missing file, and no fetch
  for (const [label, opts] of [["a missing file", { missing: true }], ["no fetch", { noFetch: true }]]) {
    const m = bare(opts), mr = m.document.getElementById("cpl-pathways-root");
    let threw = null;
    try { m.CPL_PATHWAYS_TAB._renderRoepProgram(mr, A); await settle(); } catch (e) { threw = e; }
    const s = mr.querySelector(".cplpw-rstack");
    check("(e) " + label + ": no section shows and nothing throws", !threw && (!s || s.hidden) && !mr.querySelector(".cplpw-rstack li") && !!mr.querySelector(".cplpw-rgrid"), threw && threw.message);
  }

  // (d) the card's address opens that program, by the tab's own address reading
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-pathways-root"></div></body></html>',
    { url: "https://example.org/index.html#cpl-pathways/college/Cerritos%20College/record/42158", runScripts: "outside-only" });
  const p = dom.window, bag = (o) => ({ getItem: (x) => (x in o ? o[x] : null), setItem: (x, v) => { o[x] = String(v); }, removeItem: (x) => { delete o[x]; } });
  Object.defineProperty(p, "localStorage", { value: bag({}), configurable: true });
  Object.defineProperty(p, "sessionStorage", { value: bag({}), configurable: true });
  serve(p);
  p.eval(SESSION); p.eval(DATA); p.eval(ROEP); p.eval(BACC); p.eval(MEM); p.eval(SRC);
  require("./cpl_pathways_drive.js").withList(p);
  p.Element.prototype.scrollIntoView = function () {};
  p.CPL_PATHWAYS_TAB.activate();
  await settle();
  const pr = p.document.getElementById("cpl-pathways-root");
  const pc = cards(pr);
  check("(d) the A.S.'s address opens it with its stack", pc.length === 4 && pc[2].here, pc.length);
  const go = pc[3] && pc[3].href;
  p.dispatchEvent(new p.CustomEvent("cpl-tab-activated", { detail: { tab: "exhibits" } }));
  p.history.replaceState(null, "", go || "#x");
  p.dispatchEvent(new p.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-pathways" } }));
  await settle();
  const head = pr.querySelector(".cplpw-path");
  check("(d) the planned B.S. card's address opens the Field Ironworker Supervisor pathway",
    !!head && /Field Ironworker Supervisor/.test(head.textContent) && !pr.querySelector(".cplpw-rstack li.here"), head && head.textContent.slice(0, 120));

  // (f) tokens only
  const css = (SRC.match(/var STACK_CSS = \[[\s\S]*?\]\.join/) || [""])[0];
  check("(f) the section's CSS uses tokens, no raw hex", css.length > 200 && !/#[0-9a-fA-F]{3,8}\b/.test(css));

  let failed = 0;
  for (const [name, ok, why2] of results) {
    if (!ok) { failed++; console.log("FAIL " + name + (why2 !== undefined ? "  [" + (typeof why2 === "string" ? why2 : JSON.stringify(why2)) + "]" : "")); }
  }
  console.log((results.length - failed) + "/" + results.length + " checks passed: CPL Pathways program ladders");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log("FAIL threw: " + (e && e.stack)); process.exit(1); });
