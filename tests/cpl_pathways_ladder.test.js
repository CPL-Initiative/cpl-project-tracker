// CPL Pathways: the Cerritos Ironworker pathway, high school to career.
//
// Sam, 2026-10-04, after mock-up 1: "port it to CPL Pathways. Add a simple
// graphical map summarizing the steps leading to career at the beginning.
// Allow a click through to the sections of the steps." Since 2026-12-27 it is
// the degree's own page, in the shape of the approved mock: five stops over
// the courses, each opening its own view.
//
// Guards the failure modes that would let the view look right and be wrong:
//   (a) the stops run in order, start to career, with no numbers on them, and
//       each one opens a view of its own;
//   (b) a press opens the stop in place, marks it, keeps the keyboard's place
//       and takes a step in the reader's history; no stop is a #hash link;
//   (c) every figure of the associate degree and its certificates comes from
//       the display build and the pathway's file, and the stale hand-built
//       "27–29 major units" appears nowhere;
//   (d) the facts and sources stay on the page; what is still to confirm with
//       the college shows to a signed-in reviewer alone;
//   (e) a record that cannot be read says so instead of printing a zero, and
//       offers no stop that would open nothing;
//   (f) the full tab boot loads the build; Cerritos College's List names the
//       pathway and opens it (Sam, 2026-11-06: a college first, then its List),
//       at the degree's own address, and the B.S. stop's word opens the B.S.
//       course map;
//   (g) the career stop's pay is the sourced file's, for ironworkers alone
//       (2026-12-26: a welder's pay had been read as an ironworker's).

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const read = (f) => fs.readFileSync(f, "utf8");
const SESSION = read("cpl_session.js"), DATA = read("cpl_pathways_data.js"), ROEP = read("cpl_pathways_roep_data.js");
const BACC = read("cpl_baccalaureates_data.js"), MEM = read("cpl_pathways_membership_data.js"), SRC = read("cpl_pathways.js");
const DIR = "kb/status/program_ladders/";
const HERE = "#cpl-pathways/college/Cerritos%20College/record/42158";
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0)); };

// The tab at an address, served the committed ladder files; every other read fails, so the list falls back to its file.
async function boot(hash, o) {
  o = o || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-pathways-root"></div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "outside-only" });
  const w = dom.window, loads = [];
  w.fetch = (url) => {
    const u = String(url);
    if (u.indexOf(DIR) === 0 && fs.existsSync(path.join(DIR, u.slice(DIR.length)))) {
      const body = JSON.parse(read(path.join(DIR, u.slice(DIR.length))));
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
    }
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  w.eval(SESSION);
  if (o.reviewer) { w.CPL_SESSION.get = () => ({ email: "reviewer@example.edu" }); w.CPL_SESSION.isFresh = () => true; w.CPL_SESSION.authHeaders = () => ({}); }
  w.eval(DATA);
  if (!o.noBuild && !o.late) w.eval(ROEP);
  w.eval(BACC); w.eval(MEM); w.eval(SRC);
  DRIVE.withPage(w); DRIVE.withList(w);
  w.CPL_TABS = { loadScript: (src, globalName, cb) => { loads.push(src); if (src === "cpl_pathways_roep_data.js" && !o.noBuild) w.eval(ROEP); cb(); } };
  w.Element.prototype.scrollIntoView = function () {};
  w.scrollTo = () => {};
  w.CPL_PATHWAYS_TAB.activate();
  await settle();
  return { w, loads, root: w.document.getElementById("cpl-pathways-root") };
}
const STOPS = ["Before college", "Apprenticeship", "Associate degree", "Bachelor’s degree", "Career"];

(async () => {
  // ── (a)-(d), (g) the page with the display build ──
  {
    const { w, root } = await boot(HERE);
    const parts = () => DRIVE.pageParts(root), rec = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158");
    const name = (s) => s.querySelector("b").textContent;
    let p = parts();
    check("(a) the stops come before the courses", !!(root.querySelector(".cplpy-path").compareDocumentPosition(root.querySelector(".cplpy-main")) & w.Node.DOCUMENT_POSITION_FOLLOWING));
    check("(a) they run start to career", p.stops.map(name).join() === STOPS.join(), p.stops.map(name));
    check("(a) with no numbers on them (Sam, 2026-12-05)", p.stops.every((s) => !/^\s*(\d+[.)\s]|step)/i.test(s.textContent)));
    check("(a) in a labeled, ordered list", root.querySelector("ol.cplpy-path").getAttribute("aria-label") === "The pathway");
    check("(a) the page opens on the degree, marked as where the reader is", /^Associate degree/.test(p.stop) && p.heading === "Associate degree in Field Ironworkers", [p.stop, p.heading]);
    const seen = {}, deep = w.history.length;
    for (let i = 0; i < STOPS.length; i++) {
      const s = parts().stops[i];
      if (s.getAttribute("aria-current")) continue;
      s.focus();
      DRIVE.press(w, s);
      await settle();
      p = parts();
      seen[STOPS[i]] = { heading: p.heading, main: root.querySelector(".cplpy-main").textContent, at: name(root.querySelector(".cplpy-path [aria-current]")), hash: w.location.hash,
        held: w.document.activeElement === root.querySelector(".cplpy-path [aria-current]") };
    }
    check("(a) every other stop opens a view of its own", Object.keys(seen).length === 5 && new Set(Object.values(seen).map((x) => x.heading)).size === 5, Object.values(seen).map((x) => x.heading));
    check("(b) the stop pressed is the one marked, and it keeps the keyboard's place", Object.keys(seen).every((k) => seen[k].at === k && seen[k].held), Object.keys(seen).map((k) => [k, seen[k].at, seen[k].held]));
    check("(b) each has its own address, and the degree keeps the plain one", ["/before", "/apprenticeship", "", "/bachelor", "/career"].every((e, i) => seen[STOPS[i]].hash === HERE + e), Object.values(seen).map((x) => x.hash));
    check("(b) and each press is a step in the reader's history", w.history.length === deep + 5, w.history.length - deep);
    check("(b) no stop is a #hash link", root.querySelectorAll('.cplpy-path a').length === 0);
    check("(a) no stop's view is empty", Object.values(seen).every((x) => x.main.length > x.heading.length + 80));

    // (c) the figures
    DRIVE.press(w, parts().stops[2]);
    await settle();
    p = parts();
    const fig = rec.display.figure, courses = rec.display.counts;
    check("(c) the associate's sentence states the display build's figures",
      p.says === fig.total.min + " to " + fig.total.max + " units in the major. Apprenticeship training or an exam can earn each of its " + courses.courses + " courses." && courses.here === courses.courses, p.says);
    check("(c) the stop says the same", p.stops[2].textContent.includes("All " + courses.here + " major courses earn credit"), p.stops[2].textContent);
    const file = JSON.parse(read(DIR + "cerritos.json")).programs["42158"].comes_from, both = file.filter((e) => /3600[23]/.test(e.control_number));
    const folded = root.querySelector(".cplpw-rstack").textContent;
    check("(c) the two certificates stand in the fold with their units", both.length === 2 && both.every((e) => folded.includes(e.title) && folded.includes(e.units[0] + " units")), folded.slice(0, 200));
    check("(c) 24 courses, each a card once", DRIVE.allCards(w, root).length === 24);
    // S746: the display build reads MAP's live view (kb/exhibits_adoption.json), so Cerritos's Ironworker
    // apprenticeship exhibits reach every IWAP course (f-cerritos-ironworkers-all-24-cpl-s744).
    check("(c) and each shows CPL, Welding I among them", DRIVE.allCards(w, root).every((t) => t.querySelector(".cplpw-rcpl")) && !!DRIVE.cardOf(w, root, "IWAP 40.10").querySelector(".cplpw-rcpl"));
    const whole = Object.values(seen).map((x) => x.main).join(" ") + root.textContent;
    check("(c) the stale '27–29 major units' appears nowhere", !/27\s*([–-]|to)\s*29/.test(whole));

    // Its general education, by the name Sam gave it, and what the college might add, which the college alone reads.
    const ge = [...root.querySelectorAll(".cplpy-main h4")].map((h) => h.textContent).filter((t) => /general education/i.test(t));
    check("(c) the general education section is named local general education pattern", ge.join() === "Local general education pattern", ge);
    const openings = async (who) => { DRIVE.press(w, [...root.querySelectorAll(".cplpf-who button")].find((b) => b.textContent === who)); await settle(); let n = 0; for (let i = 0; i < 5; i++) { if (!parts().stops[i].getAttribute("aria-current")) { DRIVE.press(w, parts().stops[i]); await settle(); } n += /An opening for the college/.test(root.textContent) ? 1 : 0; } DRIVE.press(w, parts().stops[2]); await settle(); return n; };
    const told = [await openings("College"), await openings("Student")];
    check("(c) an opening for the college shows on the college's side and never on a student's", told[0] > 0 && told[1] === 0, told);

    // (d) the facts and sources
    const prog = w.CPL_PATHWAYS.programs.find((x) => x.kind === "ladder"), points = prog.steps.flatMap((s) => s.points || []);
    const facts = [...root.querySelectorAll("details")].find((d) => /facts and sources behind this pathway/.test(d.querySelector("summary").textContent));
    const data = points.filter((x) => x.s === "data"), leads = points.filter((x) => x.s === "confirm");
    check("(d) every fact in our data stays on the page, in one closed fold", !!facts && !facts.open && data.length > 5 && data.every((x) => facts.textContent.includes(x.t)), data.filter((x) => !facts.textContent.includes(x.t)).map((x) => x.t));
    check("(d) with every source, and a link where it has one", (prog.sources || []).length > 0 && prog.sources.every((x) => facts.textContent.includes(x.label)) && facts.querySelectorAll("a").length === prog.sources.filter((x) => x.url).length);
    check("(d) nothing still to confirm shows to a visitor", leads.length > 0 && leads.every((x) => !whole.includes(x.t)) && !/To confirm/.test(whole), leads.filter((x) => whole.includes(x.t)).map((x) => x.t));
    check("(d) Sam's word: datasets, never scrape", !/scrape/i.test(whole));

    // (g) the pay: each figure is the source's own, by occupation code and region
    const coe = JSON.parse(read("kb/reference/coe_occupation_demand_2024_2029.json")).occupations, pay = prog.way.stops.career.pay;
    const rows = (x) => ["Los Angeles", "Orange County"].map((r) => coe.find((o) => o.soc === x.soc && o.region === r));
    const off = pay.filter((x) => rows(x).some((o, i) => !o || o.median_hourly !== x.hour[i] || o.annual_openings !== x.openings[i]));
    check("(g) every figure of pay is the source's, by occupation and region", pay.length === 3 && !off.length, off.length ? [off[0], rows(off[0])] : pay.length);
    check("(g) for ironworkers and their supervisors alone, never a welder", pay.every((x) => /^47-(2171|2221|1011)$/.test(x.soc)) && !/weld/i.test(seen.Career.main), pay.map((x) => [x.soc, x.who]));
    check("(g) and it stands on the career stop alone", /\$27 to \$48 an hour/.test(p.stops[4].textContent) && p.stops.slice(0, 4).every((s) => !/\$/.test(s.textContent)), p.stops[4].textContent);
  }
  {
    const { root } = await boot(HERE, { reviewer: true });
    const sec = root.querySelector(".cplpy-review");
    check("(d) a signed-in reviewer sees what is still to confirm with the college", !!sec && /To confirm with the college/.test(sec.textContent) && sec.querySelectorAll(".cplpy-facts li").length > 3, sec && sec.querySelectorAll(".cplpy-facts li").length);
  }

  // ── (e) neither the table nor the display build could be read ──
  {
    const { w, root } = await boot("#cpl-pathways/college/Cerritos%20College", { noBuild: true });
    check("(e) the pathway keeps its own row while its record is not in the list", DRIVE.listTitles(root).includes("Field Ironworkers, high school to career"), DRIVE.listTitles(root).join(" | "));
    DRIVE.openPathway(w, root, null, "Field Ironworkers, high school to career");
    await settle();
    const p = DRIVE.pageParts(root), main = root.querySelector(".cplpy-main");
    check("(e) a record that cannot be read says so, with a way to try again", !!main && /could not be read just now/.test(main.textContent) && [...main.querySelectorAll("button")].some((b) => b.textContent === "Try again"), main && main.textContent);
    check("(e) and prints no zero figure for the degree", !/up to 0|\b0 of|\b0 units|0 courses/i.test(root.textContent));
    check("(e) nor a stop that would open nothing", p.stops.filter((x) => x.tagName === "BUTTON").length === 0, p.stops.length);
  }

  // ── (f) the full tab boot ──
  {
    const { w, root, loads } = await boot("#cpl-pathways", { late: true });
    check("(f) the tab loads the display build when a pathway needs it", loads.includes("cpl_pathways_roep_data.js"), loads.join(","));
    check("⭐ (f) Cerritos College's List names the pathway once, by its degree", DRIVE.chooseCollege(w, root, "Cerritos College") && DRIVE.listTitles(root).filter((t) => t === "Apprenticeship: Field Ironworkers").length === 1
      && !DRIVE.listTitles(root).includes("Field Ironworkers, high school to career"), DRIVE.listTitles(root).join(" | "));
    DRIVE.openPathway(w, root, null, "Apprenticeship: Field Ironworkers");
    await settle();
    check("(f) the List opens it, at the degree's own address", DRIVE.pageParts(root).stops.length === 5 && DRIVE.pageParts(root).title === "Field Ironworkers" && w.location.hash.indexOf(HERE) === 0, w.location.hash);
    DRIVE.press(w, DRIVE.pageParts(root).stops[3]);
    await settle();
    const word = [...root.querySelectorAll(".cplpy-main button")].find((b) => b.textContent === "Open the full course map for this degree");
    check("(f) the B.S. stop carries the word that opens its course map", !!word);
    if (word) DRIVE.press(w, word);
    await settle();
    check("(f) the word opens the B.S. course map", /Field Ironworker Supervisor/.test(root.textContent) && !root.querySelector(".cplpy-path") && w.location.hash.includes("/pathway/cerritos-field-ironworker-bs"), w.location.hash);
    check("(f) and its way back still names Cerritos College", /Back to Cerritos College's pathways/.test((root.querySelector("button.cplpw-back") || {}).textContent || ""));
  }

  const failed = results.filter((r) => !r[1]);
  for (const [name, ok, why] of results) console.log(`${ok ? "  ✓" : "  ✗"} ${name}${ok || why === undefined ? "" : " — " + JSON.stringify(why).slice(0, 400)}`);
  console.log(`cpl_pathways_ladder: ${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.log("FAIL threw: " + (e && e.stack)); process.exit(1); });
