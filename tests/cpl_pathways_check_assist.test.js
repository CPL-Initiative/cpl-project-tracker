// CPL Pathways: "Check ASSIST — opens ASSIST" on a course card (Check ASSIST v2, sent to COBIx for code review).
//
// On a Bakersfield College test record built from Cerritos's Field Ironworkers A.S. (the offline pilot has no
// Bakersfield program; only the college name and three course codes are changed):
//   WELD B1A  CB05 B -> CSU campuses only
//   INDR B12  CB05 B -> CSU campuses only
//   WELD B53A CB05 C -> no campuses, a short note
// plus a CB05 A course found in the CB file, and a college whose ASSIST id is not checked (falls back to https://assist.org/).
// Guards: chip copy, clipboard text, popover starts hidden (two-row card), public-page hrefs only, no ASSIST fetch.
// Fixture note (COBIx review, 2026-12-07): the offline pilot has no Bakersfield program, so the Bakersfield test
// record is Cerritos's Field Ironworkers A.S. with the college name set to "Bakersfield College" and three course codes
// renamed to WELD B1A, INDR B12 and WELD B53A. The renamed codes are looked up in the real CB05 file, so the CB05
// results (B, B, C) are the real Bakersfield ones.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const IDS = fs.readFileSync("assist_institutions.js", "utf8");
const CB05 = fs.readFileSync("assist_cb05_transfer_status.js", "utf8");
const tick = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0)); };

function cb05Status(college, cid) {
  const ctx = { window: {} };
  require("vm").runInNewContext(CB05, ctx);
  const b = ctx.window.CPL_CB05_TRANSFER_STATUS.status[college] || {};
  for (const s of ["A", "B", "C", "X"]) if (b[s] && ("|" + b[s] + "|").includes("|" + cid + "|")) return s;
  return null;
}

async function render(college, codes) {
  const dom = new JSDOM(`<body><div id="cpl-pathways-root"></div></body>`, { runScripts: "outside-only", url: "http://localhost/" });
  const w = dom.window;
  const asked = [];
  w.fetch = (url) => { asked.push(decodeURIComponent(String(url))); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) }); };
  const copied = [];
  Object.defineProperty(w.navigator, "clipboard", { value: { writeText: (t) => { copied.push(t); return Promise.resolve(); } }, configurable: true });
  const opened = [];
  w.open = (url) => { opened.push(url); return null; };
  // Script tags the page adds (the lazy ASSIST data files) are recorded and served from disk, never from the network.
  const scripts = [];
  const origAppend = w.document.head.appendChild.bind(w.document.head);
  w.document.head.appendChild = (n) => {
    if (n.tagName === "SCRIPT" && n.src) {
      scripts.push(n.src);
      const file = n.src.replace(/^http:\/\/localhost\//, "");
      const r = origAppend(n);
      setTimeout(() => {
        if (fs.existsSync(file)) { w.eval(fs.readFileSync(file, "utf8")); if (n.onload) n.onload(); }
        else if (n.onerror) n.onerror();
      }, 0);
      return r;
    }
    return origAppend(n);
  };
  w.eval(DATA);
  w.eval(ROEP);
  w.eval(SRC);
  DRIVE.withPage(w);
  w.Element.prototype.scrollIntoView = function () {};
  const rec = JSON.parse(JSON.stringify(w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158")));
  rec.college = college;
  const all = [];
  rec.record.blocks.forEach((b) => (b.courses || []).forEach((c) => all.push(c)));
  const rename = {};
  codes.forEach((to, i) => { rename[all[i].code] = to; });
  const swap = (o) => { if (o && typeof o === "object") { for (const k of Object.keys(o)) { if (k === "code" && rename[o[k]]) o[k] = rename[o[k]]; else swap(o[k]); } } };
  swap(rec.record);
  const dc = rec.display.courses;
  Object.keys(rename).forEach((from) => { if (dc[from]) { dc[rename[from]] = dc[from]; delete dc[from]; } });
  const T = w.CPL_PATHWAYS_TAB;
  T._roepView.lay = "req"; T._roepView.who = "college";
  const root = w.document.getElementById("cpl-pathways-root");
  T._renderRoepProgram(root, rec);
  await tick();
  return { w, root, asked, copied, opened, scripts };
}
const tile = (r, code) => DRIVE.cardOf(r.w, r.root, code);
// The chip and popover move into the sidebar while it is open, so find them by the card first, then by id.
const chipIds = new WeakMap();
const chip = (r, code) => {
  const c = tile(r, code).querySelector("button.cplpw-rassist");
  if (c) { (chipIds.get(r) || chipIds.set(r, {}).get(r))[code] = c; return c; }
  return (chipIds.get(r) || {})[code];
};
const pop = (r, code) => r.w.document.getElementById(chip(r, code).getAttribute("aria-controls"));
const hrefs = (n) => [...n.querySelectorAll("a")].map((a) => a.getAttribute("href"));

(async () => {
  // A Bakersfield course with CB05 A, from the generated CB05 file.
  const ctx = { window: {} };
  require("vm").runInNewContext(CB05, ctx);
  const bk = ctx.window.CPL_CB05_TRANSFER_STATUS.status["BAKERSFIELD COLLEGE"];
  const aCourse = (bk.A || "").split("|").find(Boolean);
  check("setup: a Bakersfield CB05 A course exists in the CB05 file", !!aCourse, aCourse);
  check("setup: CB file statuses for the samples", cb05Status("BAKERSFIELD COLLEGE", "WELDB1A") === "B" && cb05Status("BAKERSFIELD COLLEGE", "INDRB12") === "B" && cb05Status("BAKERSFIELD COLLEGE", "WELDB53A") === "C");

  const r = await render("Bakersfield College", ["WELD B1A", "INDR B12", "WELD B53A", aCourse]);
  await tick();

  // chip copy and closed state
  ["WELD B1A", "INDR B12", "WELD B53A", aCourse].forEach((c) => chip(r, c));
  const c1 = chip(r, "WELD B1A");
  check("chip reads “Check ASSIST — opens ASSIST”", c1 && c1.textContent === "Check ASSIST — opens ASSIST", c1 && c1.textContent);
  const cards = DRIVE.allCards(r.w, r.root);
  check("every card carries the chip", cards.length > 10 && cards.every((t) => t.querySelector("button.cplpw-rassist")), cards.length);
  const shown = (t) => [...t.children].filter((n) => !n.hidden).map((n) => n.className);
  check("the chip sits in the card details (sidebar), the popover starts hidden, and the card shows its code, its title, its marks and its certifications alone",
    cards.every((t) => pop0(t) && shown(t).every((x) => /^(cplpw-rtop|ttl|cplpw-rchips|cplpyq)$/.test(x))));
  function pop0(t) { const p = t.querySelector(".cplpw-assist-pop"); const c = t.querySelector(":scope > .cplpw-rassistbox[hidden] > button.cplpw-rassist"); return p && p.hidden && c && !t.querySelector(".cplpw-rtop .cplpw-rassist"); }
  check("the id file is requested when cards are drawn (small file), the CB05 file is not",
    r.scripts.some((s) => /assist_institutions\.js$/.test(s)) && !r.scripts.some((s) => /assist_cb05_transfer_status\.js$/.test(s)), r.scripts.join(","));

  // WELD B1A (B): the course code opens the sidebar, which shows the chip; Close puts it back
  tile(r, "WELD B1A").querySelector(".cplpw-rcode").click();
  await tick();
  const side = r.w.document.getElementById("cplpw-cside");
  const sbox = side && side.querySelector(".cplpw-rassistbox");
  check("the course sidebar shows Check ASSIST under the description", sbox && !sbox.hidden && sbox.querySelector("button.cplpw-rassist") === c1);
  c1.click();
  await tick(); await tick();
  const p1 = pop(r, "WELD B1A");
  check("WELD B1A: click copies “WELD B1A”", r.copied[r.copied.length - 1] === "WELD B1A", r.copied.join("|"));
  const toast = r.w.document.getElementById("cplpw-assist-toast");
  check("WELD B1A: toast says copied, paste into ASSIST’s filter (or Ctrl+F)", toast && !toast.hidden && /Copied WELD B1A — paste into ASSIST’s filter \(or Ctrl\+F\)/.test(toast.textContent), toast && toast.textContent);
  check("the chip click opens no tab of its own (no empty college page)", r.opened.length === 0, r.opened.join("|"));
  check("the popover is a disclosure: chip has aria-expanded/aria-controls, popover has no dialog role",
    c1.getAttribute("aria-controls") === p1.id && !p1.hasAttribute("role"), p1.getAttribute("role"));
  const order = [...p1.querySelectorAll("a")];
  const firstCampus = order.findIndex((a) => /agreement=\d+&/.test(a.getAttribute("href")));
  const collegeIdx = order.findIndex((a) => /then choose a campus/.test(a.textContent));
  check("campus-pair links come before the college-level link", firstCampus >= 0 && collegeIdx > firstCampus && collegeIdx === order.length - 1, order.map((a) => a.textContent).join("|"));
  check("college-level link is worded honestly", /Open ASSIST for Bakersfield College \(then choose a campus\)/.test(p1.textContent) && /asks you to choose a campus before it lists agreements/.test(p1.textContent) && !/agreements on ASSIST/.test(p1.textContent));
  check("WELD B1A: popover open", !p1.hidden && c1.getAttribute("aria-expanded") === "true");
  check("WELD B1A: CB05 B says CSU only", /CB05 B: transferable to CSU only/.test(p1.textContent), p1.textContent.slice(0, 300));
  const h5 = [...p1.querySelectorAll("h5")].map((h) => h.textContent);
  check("WELD B1A: only CSU campuses listed (all 23 CSU)", h5.length === 1 && /^California State University \(23\)$/.test(h5[0]), h5.join("|"));
  check("CSU list includes San Diego State, San Marcos and Cal Poly Humboldt", /San Diego State University/.test(p1.textContent) && /California State University, San Marcos/.test(p1.textContent) && /California Polytechnic University, Humboldt/.test(p1.textContent));
  const fresno = [...p1.querySelectorAll("a")].find((a) => /Fresno/.test(a.textContent));
  check("WELD B1A: CSU Fresno link is the public Bakersfield→Fresno results page",
    fresno && fresno.getAttribute("href") === "https://assist.org/transfer/results?year=77&institution=84&agreement=29&agreementType=to&view=agreement&viewBy=major", fresno && fresno.getAttribute("href"));
  check("WELD B1A: the popover says a listed campus is not an articulation", /not a statement that this course articulates there/.test(p1.textContent));

  // INDR B12 (B)
  chip(r, "INDR B12").click();
  await tick(); await tick();
  const p2 = pop(r, "INDR B12");
  check("INDR B12: WELD B1A popover closed, INDR B12 open", p1.hidden && !p2.hidden);
  check("INDR B12: click copies “INDR B12”", r.copied[r.copied.length - 1] === "INDR B12", r.copied.join("|"));
  const csub = [...p2.querySelectorAll("a")].find((a) => /Bakersfield$/.test(a.textContent.trim()));
  check("INDR B12: CB05 B, CSU only, CSU Bakersfield pair link", /CB05 B/.test(p2.textContent) && csub && /agreement=98&/.test(csub.getAttribute("href")), csub && csub.getAttribute("href"));

  // WELD B53A (C)
  chip(r, "WELD B53A").click();
  await tick(); await tick();
  const p3 = pop(r, "WELD B53A");
  check("WELD B53A: CB05 C note, no campus list", /CB05 C: not transferable\. No UC or CSU campuses are listed/.test(p3.textContent) && p3.querySelectorAll("ul").length === 0, p3.textContent.slice(0, 400));
  check("WELD B53A: still offers the sending college’s ASSIST page", hrefs(p3).some((h) => h === "https://assist.org/transfer/results?year=77&institution=84&agreementType=to&view=agreement"), hrefs(p3).join("|"));

  // A course
  chip(r, aCourse).click();
  await tick(); await tick();
  const p4 = pop(r, aCourse);
  const h4 = [...p4.querySelectorAll("h5")].map((h) => h.textContent);
  check("CB05 A: UC and CSU campuses listed", /CB05 A: transferable to UC and CSU/.test(p4.textContent) && h4.length === 2 && /University of California \(9\)/.test(h4[0]) && /California State University \(23\)/.test(h4[1]), h4.join("|"));
  check("independent colleges are not listed as transfer campuses", !/Pepperdine|Loyola|Simpson/.test(p4.textContent));

  // Escape closes
  p4.dispatchEvent(new r.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  check("Escape closes the popover", p4.hidden);
  const closeB = r.w.document.querySelector("#cplpw-cside .cplpw-cside-close");
  if (closeB) closeB.click();
  await tick();
  check("Close puts the hidden chip back on its card", (() => { const all = DRIVE.allCards(r.w, r.root); return all.length > 10 && all.every((t) => { const b = t.querySelector(":scope > .cplpw-rassistbox"); return b && b.hidden; }); })());

  // all links public assist.org pages
  const allHrefs = [...r.root.querySelectorAll(".cplpw-assist-pop a")].map((a) => a.getAttribute("href")).concat(r.opened);
  check("every ASSIST link is a public https://assist.org/ page (no /api, no prod.assistng.org)",
    allHrefs.length > 0 && allHrefs.every((h) => /^https:\/\/assist\.org\/(transfer\/results\?|$)/.test(h) && !/\/api\/|assistng/.test(h)), allHrefs.filter((h) => !/^https:\/\/assist\.org\//.test(h)).join("|"));
  check("nothing requested assist.org or prod.assistng.org", !r.asked.concat(r.scripts).some((u) => /assist\.org|assistng/.test(u)), r.asked.concat(r.scripts).filter((u) => /assist/.test(u)).join("|"));

  // a college whose sending id is not checked -> one link to ASSIST, and no list of campuses that all open the same page
  const u = await render("Riverside City College", ["WELD B1A"]);
  await tick();
  chip(u, "WELD B1A").click();
  await tick(); await tick();
  const pu = pop(u, "WELD B1A");
  check("unchecked sending college: the chip click opens no tab", u.opened.length === 0, u.opened.join("|"));
  check("⭐ unchecked sending college: one link to ASSIST, no list of campuses, and the words say what to choose there",
    hrefs(pu).join("|") === "https://assist.org/" && pu.querySelectorAll("ul").length === 0
      && /Open ASSIST, then choose Riverside City College and the campus a student has in mind\./.test(pu.textContent), pu.textContent);
  check("unchecked sending college: whether the course transfers still shows, with no list promised after it",
    /CB05 [AB]: transferable to (UC and CSU|CSU only)\.(?! *(UC|CSU))/.test(pu.textContent) || /CB05 (C|transfer status)/.test(pu.textContent), pu.textContent);
  check("unchecked sending college: nothing speaks of an institution id", !/institution id|landing page/i.test(pu.textContent));

  // cerritos sending id checked
  // A Cerritos course with CB05 A or B, so the campus list is drawn.
  const cctx = { window: {} }; require("vm").runInNewContext(CB05, cctx);
  const cer = cctx.window.CPL_CB05_TRANSFER_STATUS.status["CERRITOS COLLEGE"];
  const cerKey = ((cer.A || "") + "|" + (cer.B || "")).split("|").find((k) => /^[A-Z]+\d/.test(k));
  const cerCourse = cerKey.replace(/^([A-Z]+)(\d.*)$/, "$1 $2");
  const ce = await render("Cerritos College", [cerCourse]);
  await tick();
  chip(ce, cerCourse).click();
  await tick(); await tick();
  const pce = pop(ce, cerCourse);
  check("Cerritos (checked id 104): campus links are Cerritos→campus pair pages; college link last, worded for choosing a campus",
    ce.opened.length === 0 && (() => { const c = [...pce.querySelectorAll("ul")].flatMap((u) => [...u.querySelectorAll("a")]); return c.length > 0 && c.every((a) => a.getAttribute("href").includes("institution=104&agreement=")); })()
    && /Open ASSIST for Cerritos College \(then choose a campus\)/.test(pce.textContent), hrefs(pce).slice(0, 3).join("|"));
  const allA = [...r.root.querySelectorAll(".cplpw-assist-pop a"), ...pu.querySelectorAll("a"), ...pce.querySelectorAll("a")];
  check("every ASSIST link has rel=\"noopener noreferrer\" and target=_blank",
    allA.length > 0 && allA.every((a) => a.getAttribute("rel") === "noopener noreferrer" && a.getAttribute("target") === "_blank"));

  // source guards
  const block = SRC.slice(SRC.indexOf("Check ASSIST v2 on a course card"), SRC.indexOf("function roepTile(rec, c, b)"));
  check("ASSIST block has no fetch/XHR and no assist.org/api or prod.assistng.org URL",
    !/\bfetch\s*\(|XMLHttpRequest|https?:\/\/[^"']*\/api\/|https?:\/\/prod\.assistng/.test(block));
  check("every id in assist_institutions.js is marked checked from a public page and names its source page", (() => {
    const c = { window: {} }; require("vm").runInNewContext(IDS, c);
    const d = c.window.CPL_ASSIST_INSTITUTIONS;
    return d.academic_year.checked_from_public_page && /^https:\/\/assist\.org\//.test(d.academic_year.source_page)
      && d.sending.concat(d.receiving).every((e) => e.checked_from_public_page === true && /^https:\/\/assist\.org\/transfer\/results\?/.test(e.source_page) && Number.isInteger(e.assist_id));
  })());

  const failed = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "ok   " : "FAIL ") + x[0] + (x[1] || x[2] == null ? "" : "  -> " + x[2])));
  console.log(`${results.length - failed.length}/${results.length} checks passed: CPL Pathways Check ASSIST`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
