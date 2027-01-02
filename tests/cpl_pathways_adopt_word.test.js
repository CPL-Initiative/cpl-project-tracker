// CPL Pathways: the Adopt word on a catalog-record course card (Sam, 2026-11-30: put the Adopt chip back on the card).
//
// #3412 item 4 (2026-11-16) put one Adopt chip on each catalog-record course card; the compact cards (2026-11-27) moved
// it into the card's hidden region, so it showed only in the course sidebar. Guards, on Cerritos's Field Ironworkers
// A.S. (cerritos_42158), as a college sees it:
//   (a) a card with exhibits to adopt shows one visible Adopt button, outside the hidden region: at the head of the
//       certifications it could adopt (Sam, 2026-12-28), or among its marks where it has none;
//   (b) a card with only For consideration exhibits shows one too;
//   (c) a card with nothing to adopt shows none;
//   (d) the marks stand under the title, ahead of the card's certifications, and a card with none has no such line;
//   (e) clicking Adopt opens Request Adopt beside the page (Sam, 2026-12-27, on the mock) with that course's exhibits,
//       and says it is open;
//   (f) the full chip stays on the card, unseen, and the word reads its name from it;
//   (g) a student sees the same Adopt words as a college (Sam, 2026-12-28);
//   (h) beside a CPL chip the word stands only where another credential could also earn the course, and it names that
//       credential and a college (Sam, 2026-12-15: "There shouldn't be an Adopt chip beside a CPL chip unless there is
//       another credential that could potentially earn credit for the course").
// Run from repo root: `npm test` (or `node tests/cpl_pathways_adopt_word.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const ADOPT_PANEL = fs.readFileSync("adopt_panel.js", "utf8");
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 30));

(async function () {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-pathways-root"></div></body></html>',
    { runScripts: "outside-only", url: "https://example.org/cpl/" });
  const w = dom.window;
  w.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
  w.eval(ADOPT_PANEL); w.eval(DATA); w.eval(ROEP); w.eval(SRC); DRIVE.withPage(w);
  w.CPL_ADOPT_PANEL.setCatalog({ credentials: [], colleges: [] });
  w.Element.prototype.scrollIntoView = function () {};
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = JSON.parse(JSON.stringify(w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158")));
  const courses = rec.display.courses;
  const has = (k) => !!(courses[k].adopt && (courses[k].adopt.credentials || []).length);
  // Every course of this program earns credit at Cerritos, so three are set to earn none, as most programs' courses do:
  // one that other colleges give credit for, one with a For consideration exhibit alone, and one with nothing to adopt.
  const adoptCode = Object.keys(courses).find(has);
  const bare = Object.keys(courses).filter((k) => !has(k) && !(courses[k].consider || []).length);
  [adoptCode, bare[0], bare[1]].forEach((k) => { delete courses[k].here; });
  const consCode = bare[0];
  courses[consCode].consider = [{ credential: "Rigging Qualification", cid: "", credit: "3 units", colleges_n: 2 }];
  const bareCode = bare[1];
  T._roepView.lay = "req"; T._roepView.who = "college";
  T._renderRoepProgram(root, rec);
  await wait(40);

  const tile = (code) => DRIVE.cardOf(w, root, code);
  // Since 2026-12-28 the word leads the card's chips where it has certifications to adopt (cpl_pathways_certs.js), and
  // stands among the marks where it has none, so a card says Adopt once.
  const word = (t) => { const all = t ? [...t.querySelectorAll("button.cplpw-rcadopt")] : [], chips = t && t.querySelector(".cplpyq-kind[aria-label=Adopt]"); return all.length === 1 && all[0].parentNode === (chips || t.querySelector(".cplpw-rchips")) ? all[0] : null; };
  const visible = (n) => { for (let x = n; x; x = x.parentElement) if (x.hidden) return false; return true; };

  const ta = tile(adoptCode), wa = word(ta);
  check("(a) a Could adopt card shows one Adopt button, at the head of its chips or among its marks", !!wa && wa.textContent === "Adopt", adoptCode);
  check("(a) the button sits outside the hidden region and is visible", !!wa && !wa.closest(".cplpw-rmore") && visible(wa));
  check("(a) it names the course and the sidebar it opens", !!wa && /^Adopt CPL for /.test(wa.getAttribute("aria-label")) &&
    wa.getAttribute("aria-label").indexOf(adoptCode) > 0 && wa.getAttribute("aria-controls") === "cplpw-cside" &&
    !wa.hasAttribute("aria-haspopup") && wa.getAttribute("aria-expanded") === "false");
  const wc = word(tile(consCode));
  check("(b) a For consideration card shows the Adopt button too", !!wc && visible(wc), consCode);
  const tb = tile(bareCode);
  check("(c) a card with nothing to adopt shows no adopt control anywhere", !!tb && !tb.querySelector(".cplpw-rcadopt, .cpladp-chip"), bareCode);
  const tiles = DRIVE.allCards(w, root);
  const shown = (t) => [...t.children].filter((n) => !n.hidden).map((n) => n.className);
  const wrong = tiles.filter((t) => shown(t).join("+") !== "cplpw-rtop+ttl" + (t.querySelector(".cplpw-rcpl, .cplpw-rchips .cplpw-rcadopt") ? "+cplpw-rchips" : "") + (t.querySelector(".cplpyq") ? "+cplpyq" : ""));
  check("(d) the marks stand under the title, ahead of the card's certifications, and a card with none has no such line", tiles.length > 0 && !wrong.length, wrong[0] && shown(wrong[0]).join("+"));
  // Sam, 2026-12-27: "take off the underlines on the links and just rely on the blue to indicate clickable".
  const sheet = [...w.document.querySelectorAll("style")].map((x) => x.textContent).join("\n");
  const rule = (end) => (sheet.match(new RegExp("[^\\n{}]*\\.cplpw-rcadopt" + end + "[^{}]*\\{[^}]*\\}")) || [""])[0];
  const rest = rule("(?=[,\\s])"), hover = rule(":hover"), keys = rule(":focus-visible");
  check("(d) the word is blue with a 24px target, on tokens, with no underline until a pointer or the keyboard reaches it",
    /min-height:24px/.test(rest) && /color: var\(--link-text\)/.test(rest) && /text-decoration:none/.test(rest) && !/#[0-9a-fA-F]{3,6}\b/.test(rest)
      && /text-decoration:underline/.test(hover) && /text-decoration:underline/.test(keys), [rest.slice(-300), hover.slice(-120), keys.slice(-120)]);
  const full = ta.querySelector(":scope > .cplpw-radopts .cpladp-chip");
  check("(f) the full chip stays on the card, unseen, for the word to read", !!full && !visible(full) && /give(s)? CPL for this course\.$|^Request Adopt/.test(full.textContent), full && full.textContent);
  check("(f) the word carries the full label as its tooltip", !!wa && !!full && wa.title === full.textContent);

  wa.dispatchEvent(new w.Event("click", { bubbles: true }));
  await wait(30);
  const panel = root.querySelector("#cplpw-cside"), over = w.document.getElementById("cplpw-panel");
  const info = courses[adoptCode];
  const rows = panel ? [...panel.querySelectorAll(".cpladp-row")] : [];
  check("(e) clicking Adopt opens Request Adopt beside the page, never over it, and says it is open", !!panel && panel.querySelector("h3").textContent === "Request Adopt" && !(over && !over.hidden) && wa.getAttribute("aria-expanded") === "true");
  check("(e) it lists that course's exhibits", rows.length === info.adopt.credentials.length + (info.consider || []).length, rows.length);
  check("(e) it names the course, and its card is marked", !!panel && panel.querySelector(".cplpyc-sub").textContent.indexOf(adoptCode + ", ") === 0 && ta.classList.contains("open"), panel && panel.textContent.slice(0, 120));

  // Everyone sees what could be adopted (Sam, 2026-12-28), so the Student viewer shows the words the College viewer shows.
  const inCollege = tiles.filter((t) => t.querySelector(".cplpw-rcadopt")).length;
  T._roepView.who = "public";
  T._renderRoepProgram(root, rec);
  await wait(40);
  check("\u2b50 (g) a student sees the same Adopt words as a college", inCollege > 0 && DRIVE.allCards(w, root).length === tiles.length && DRIVE.allCards(w, root).filter((t) => t.querySelector(".cplpw-rcadopt")).length === inCollege, inCollege);
  T._roepView.who = "college";

  // Beside a CPL chip: nothing, unless the record holds another credential the college has not adopted for the course.
  const both = Object.keys(courses).filter((k) => courses[k].here);
  T._renderRoepProgram(root, rec);
  await wait(40);
  const alone = both.filter((k) => !has(k) && !(courses[k].consider || []).length);
  check("(h) a CPL chip stands alone where no other credential could earn the course", alone.length > 0 && alone.every((k) => { const t = tile(k); return t.querySelector(".cplpw-rcpl") && !word(t); }), alone.length);
  courses[alone[0]].adopt = { credentials_n: 1, colleges_n: 1, credentials: [{ credential: "Certified Rigger", colleges: ["Fresno City College"] }] };
  courses[alone[1]].consider = [{ credential: "Rigging Qualification", cid: "", credit: "3 units", colleges_n: 0 }];
  T._renderRoepProgram(root, rec);
  await wait(40);
  const beside = word(tile(alone[0])), said = "Another credential could also earn this course: Certified Rigger, at Fresno City College";
  check("(h) beside a CPL chip the word names the other credential and a college that gives it",
    !!beside && !!tile(alone[0]).querySelector(".cplpw-rcpl") && beside.title === said && beside.getAttribute("aria-label") === "Adopt CPL for " + alone[0] + ": " + said, beside && beside.title);
  const state = word(tile(alone[1]));
  check("(h) and names a statewide recommendation no college has taken up yet", !!state && state.title === "Another credential could also earn this course: Rigging Qualification", state && state.title);

  let failed = 0;
  for (const [name, ok, why] of results) {
    if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
  }
  console.log((results.length - failed) + "/" + results.length + " checks passed");
  w.close();
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
