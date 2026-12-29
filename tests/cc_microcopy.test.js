// College Collections says a thing in few words (Sam, 2026-12-29: "Stop overexplaining in COBI's UI. Most things should be understood from
// a simple, minimal label ... A button names the action and its object in 1 to 3 words ... No sentence on a button ... Put method notes
// behind a hover or the sidebar, never on the face of the page.").
//
// WHAT THIS GUARDS, on the real router, the real files and the page a person meets:
//   (B) no button carries more than four words, a count in parentheses aside. A name from the data is itself: a row's title, a college, a
//       course, a connection. So is an answer: a round's Save names what it saves;
//   (S) none of the sentences cut that day comes back, in any file that draws the page;
//   (F) no file of the repository is named on the face, before a person opens a fold made for the team;
//   (Q) no heading, column or label opens on a question word;
//   (N) a method note that left the face is still there: the card's or label's hover, and text a screen reader reads; what 100% means
//       stands under About this list, in a row's details, and never over a list.
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + (typeof why === "string" ? why : JSON.stringify(why)).slice(0, 900) + "]")); }

const HIDDEN = ".cdd-sr, .cmf-vh, .eta-vh, .cho-vh, .ccol-vh, [hidden], script, style";
const tidy = (s) => String(s || "").replace(/\s+/g, " ").trim();
/* What a person sees: the hidden text left out, and with it the body of every closed fold. */
function face(node, folds) {
  const c = node.cloneNode(true);
  c.querySelectorAll(HIDDEN).forEach((x) => x.remove());
  if (folds) c.querySelectorAll("details:not([open])").forEach((d) => Array.from(d.childNodes).forEach((k) => { if (k.nodeName !== "SUMMARY") k.remove(); }));
  c.querySelectorAll("div, p, li, td, th, dt, dd, h2, h3, h4, h5, button, span").forEach((x) => x.appendChild(c.ownerDocument.createTextNode(" ")));
  return tidy(c.textContent);
}
const words = (s) => (s.replace(/ ?\([\d,]+ ?\)$/, "").match(/[A-Za-z0-9][^\s]*/g) || []).length;
/* A name or an answer, which is as long as it is. */
const NAMES = ".ccol-item-btn, .cdd-name, .cdd-plat, .cdd-hunt-open, .cdd-sort, .cdd-tile, .cdc-in-agree, .eta-pill, .how-b, [data-sort], .cdd-plo summary, .cdd-psec summary";
const isName = (b) => b.matches(NAMES) || (b.closest("#ccol-round") && /^Save: /.test(tidy(b.textContent)));
const FILE = /\b[\w./-]*\w\.(?:json|js|py|sql|yml|md)\b|\b(?:kb|docs|scripts|chatbox)\/[\w./-]+/;
const QUESTION = /^(How|What|Where|When|Why|Who|Which)\b/;

/* The sentences cut on December 29, 2026, as the page read that morning. */
const CUT = [
  "Canonical exhibit titles, one row per unified title, folded from the local MAP titles in",
  "Every credit-recommendation group from the daily worklist.",
  "Active COCI program records, paged live.",
  "Local college courses that have SLO rows, paged live.",
  "Each statement as a college wrote it, one row for each",
  "The list loads as you scroll.",
  "Distinct skill lines the issuer published, from",
  "Outside datasets and platforms that share information with COBI, or could.",
  "Distinct agency issuers from the industry credential catalog and from issuing agencies recorded on MAP exhibits.",
  "This list is team working material.",
  "Move a list, or hide it. This browser remembers your choice",
  "Each count is the rows this page has read, or an as-of figure named in the list.",
  "This order comes from set rules",
  "A job comes back to the list above as soon as something new needs a ruling.",
  "No synthesized description is on file for this record.",
  "Confirm or change its common subject, or correct its name",
  "A cause shows its programs below it; a program opens what we hold about it",
  "Sorted highest program requirements passing first",
  "The leadership view of the clock: progress, the ETA, the phase, and the levers.",
  "The full clock: the phases, the dates, how far we have come",
  "The plan behind this clock, on one page:",
  "Name the words, pick the common course to keep, untick what does not belong, then gather.",
  "Capitals do not matter.",
  "Give the place it keeps its course outlines, or drop the files.",
  "It is in the private store under your name.",
  "The systems behind this college's data, and how we read each",
  "The COBI proxy did not confirm the Commons rebuild",
  "which is not deployed yet",
  "A personal one-time link, emailed to an address on the reviewer list."
];

(async function () {
  /* (S) Comments may tell the history; a string that can reach the page may not. */
  const files = fs.readdirSync(ROOT).filter((f) => /^commons(_\w+)?\.js$/.test(f) && f !== "commons_deck.js");   /* each slide's words are Sam's */
  const code = files.map((f) => [f, fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")]);
  check("(S) the files that draw the page are read", files.length > 20, files.length);
  const back = CUT.map((s) => [s, code.filter((c) => c[1].indexOf(s) >= 0).map((c) => c[0])]).filter((x) => x[1].length);
  check("(S) ⭐ none of the " + CUT.length + " cut sentences is back", !back.length, back);

  const P = M.page(ROOT, "all"), d = P.d, w = P.w, $ = (s) => d.querySelector(s), $$ = (s) => Array.from(d.querySelectorAll(s));
  const long = {}, named = {}, asks = {}, goal = [], seen = [];
  const press = async (b, t) => { b.click(); await M.settle(t || 20); };
  function look(view, o) {
    const pane = $("#tab-commons"); seen.push(view);
    pane.querySelectorAll("button, summary").forEach((b) => { if (b.closest("[hidden]") || isName(b)) return; const t = face(b); if (words(t) > 4) long[t] = long[t] || view; });
    pane.querySelectorAll("h2, h3, h4, h5, th, dt, legend, label, button, summary").forEach((h) => { const t = face(h); if (QUESTION.test(t) && !(o && o.asks && o.asks.test(t))) asks[t.slice(0, 80)] = asks[t.slice(0, 80)] || view; });
    const shows = face(pane, true), f = o && o.data ? null : FILE.exec(shows); if (f) named[f[0]] = named[f[0]] || view;
    if (/100% means/.test(shows)) goal.push(view);
  }

  w.localStorage.removeItem("cpl_team_pass");
  M.go(P, "#commons"); await M.settle(120); look("signed out");
  w.localStorage.setItem("cpl_team_pass", "made-up"); w.dispatchEvent(new w.Event("cpl-team-pass-unlocked"));
  M.go(P, "#dashboard"); M.go(P, "#commons"); await M.settle(120);
  for (const id of ["#ccol-phase-more", "#ccol-arrange"]) { await press($(id)); look(id === "#ccol-arrange" ? "Arrange lists" : "Phase 1 details"); await press($(id)); }
  const L = w.CPL_CANONICAL_LISTS; let about = false;
  for (const list of L.LISTS) {
    M.go(P, "#commons/lists/" + list); await M.settle(50); look(list);
    const row = $(".ccol-table tbody tr td button"); if (row) { await press(row, 30); look(list + ", a row's details"); }
    if (list === "subjects") about = !!$(".ccol-side details.ccol-about #ccol-goal");
    if ($("#ccol-ai-open")) { await press($("#ccol-ai-open"), 20); look(list + ", AI Assist"); }
  }
  const J = w.CPL_COMMONS_JOBS, jobs = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/status/priority_items.json"), "utf8")).items;
  /* The hunts job lists the team's own notes on each source, and some of those name a file. */
  for (const it of jobs) { M.go(P, J.address(it.id)); await M.settle(30); look("the job " + it.id, { data: it.id === "hunts" }); }
  for (const tab of ["colleges", "catalogs", "programs", "outlines", "more", "more/eta"]) { M.go(P, "#commons/bar/" + tab); await M.settle(80); look("the Collect bar, " + tab); }
  M.go(P, "#commons/bar/colleges"); await M.settle(80);
  const tiles = $$("#cmn-over .cdd-tile"), noted = tiles.filter((t) => t.querySelector("[data-tile-note]"));
  check("(N) ⭐ a figure card's method note is its hover and hidden text, never on its face", noted.length >= 5
    && noted.every((t) => { const q = t.querySelector("[data-tile-note]"); return q.matches(HIDDEN) && tidy(t.title) === tidy(q.textContent) && face(t).indexOf(tidy(q.textContent)) < 0; }), noted.map((t) => face(t).slice(0, 60)));
  const open = $("#cmn-over [data-expand]"); await press(open, 40); look("the Collect bar, a college's row");
  await press($("#cmn-over [data-panel-open]"), 80);
  /* The map card's Where is the word kb/cdc_data_dictionary.json defines for that line. */
  look("a college's panel", { asks: /^Where$/ });
  const labels = $$("#cdd-panel dt").filter((x) => x.querySelector(".cdd-sr"));
  check("(N) ⭐ a label's method note is its hover and hidden text", labels.length >= 2 && labels.every((x) => tidy(x.title) === tidy(x.textContent) && words(face(x)) < words(tidy(x.textContent))), labels.map((x) => face(x)));
  M.go(P, "#commons/course/CCC000400628"); await M.settle(80); look("a course's hand-over");

  check("the walk met the page: " + seen.length + " views", seen.length >= 45 && $$("#commons-root .ccol-tab").length >= 13, seen.length);
  check("(B) ⭐ no button carries more than four words, a name from the data or an answer aside", !Object.keys(long).length, long);
  check("(F) ⭐ no file of the repository is named on the face", !Object.keys(named).length, named);
  check("(Q) ⭐ no heading, column or label opens on a question word", !Object.keys(asks).length, asks);
  check("(N) ⭐ what 100% means is under About this list, and on no view's face", about && !goal.length, [about, goal]);

  console.log(bad ? bad + " of " + n + " checks failed" : n + "/" + n + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
