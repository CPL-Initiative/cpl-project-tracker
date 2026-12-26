// College Collections is the one view at #commons (Sam, 2026-12-25: one Commons view, "Keep #commons as its address, with
// #commons/lists as an alias"; College Collections, step 8). The Collect bar and a course's hand-over panel open over it.
//
// WHAT THIS GUARDS, on the real router, the real files and the page a person meets:
//   (W) every Commons address opens College Collections, the bar's and a course's over it, and none opens the old front page;
//   (C) Close, Escape and browser Back leave the bar or the panel, put the list's address back and give the focus back;
//   (L) a list changes beneath an open bar, and the bar stays;
//   (O) signed out, the name, the Phase 1 bar, every card and AI Assist draw, the lock stands in the list's place, and no list is read;
//   (R) Refresh reads the figures again, and again() draws an open bar from fresh files;
//   (G) the open list's goal shows, in the words its card carried;
//   (B) a course's or a college's side panel stands beside the lists and the bar, never over them (Sam, 2026-11-23); the page gives up its room;
//   (F) the keyboard keeps its place: Work it here lands on the job's heading, and Close goes back to AI Assist, later reads included;
//   (S) signing in keeps what the address named, brings a hand-over's form, and a renewed sign-in keeps what was typed in it.
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + why + "]")); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : ""), file = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));

/* The Commons tab at an address: signed out unless `in`; `asked` holds every address the page reads. */
async function at(hash, o) {
  const P = M.page(ROOT, "all"), real = P.w.fetch, asked = [];
  if (!(o && o.in)) P.w.localStorage.removeItem("cpl_team_pass");
  P.w.fetch = function (u) { asked.push(String(u)); return real.apply(this, arguments); };
  M.go(P, hash); await M.settle(120);
  return Object.assign(P, { asked, $: (s) => P.d.querySelector(s), $$: (s) => Array.from(P.d.querySelectorAll(s)), hash: () => String(P.w.location.hash),
    go: async (h) => { M.go(P, h); await M.settle(80); }, press: async (s) => { (typeof s === "string" ? P.d.querySelector(s) : s).click(); await M.settle(80); },
    say: async (name) => { P.w.dispatchEvent(new P.w.Event(name)); await M.settle(120); } });
}
const live = (p) => p.asked.filter((u) => /\/rest\/v1\//.test(u)), name = (p) => txt(p.$("#commons-root h2")), openTab = (p) => txt(p.$("#cmn-over [role=tab][aria-selected=true]"));
const esc = (p) => { p.d.activeElement.dispatchEvent(new p.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); return M.settle(80); };

(async function () {
  const COURSE = "CCC000400628", LISTS = ["subjects", "courses", "credentials"];

  /* (W) */
  let p = await at("#commons", { in: true });
  const cc = (q) => /^College Collections/.test(name(q)) && q.$$("#commons-root .ccol-tab").length >= 14 && !q.$(".cmf-page");
  check("(W) ⭐ #commons opens College Collections", cc(p) && p.hash() === "#commons", name(p) + " " + p.hash());
  for (const h of ["#commons/lists", "#commons/lists/courses", "#commons/jobs", "#commons/jobs/2", "#commons/needs-you", "#commons/card/courses", "#commons/details", "#commons/build", "#commons/front"]) {
    await p.go("#dashboard"); await p.go(h);
    check("(W) " + h + " opens it too, never the old front page", cc(p) && !p.$("#cmf-cview"), name(p) + " at " + p.hash());
  }
  await p.go("#commons/bar/outlines");
  check("(W) ⭐ the bar's address opens the bar over College Collections", cc(p) && /^Outlines/.test(openTab(p)) && !p.$("#commons-root #cmf-cview"), openTab(p));
  await p.go("#collect/slos");
  check("(W) an old Collect address opens the bar", cc(p) && /^#commons\/bar\/more\/slos$/.test(p.hash()) && !!p.$("#cmn-over #cdd-slos"), p.hash());
  await p.go("#commons/course/" + COURSE);
  check("(W) ⭐ a course's address opens its hand-over panel over it, and the bar goes", cc(p) && !!p.$("#cho-panel-h") && !p.$("#cmf-cview"), p.hash());

  /* (B) A simulated page has no widths, so this pins what the browser checks measured: the pane is marked while a panel is open, and the
     styles take the panel's width from the lists (.ccol) and from the bar. */
  const css = (q) => q.$$("style").map((e) => e.textContent).join("\n"), pane0 = p.$("#tab-commons");
  check("(B) ⭐ a course's panel takes its room from the lists", pane0.classList.contains("cho-open") && css(p).indexOf(".cho-open .ccol { margin-right:var(--cho-pw") > 0, pane0.className);

  /* (C) */
  await esc(p);
  check("(B) and gives it back on Close", !pane0.classList.contains("cho-open"), pane0.className);
  check("(C) Escape closes the course's panel and puts the list's address back", !p.$("#cho-panel:not([hidden]) .cho-box") && /^#commons\/lists\//.test(p.hash()), p.hash());
  check("(C) ⭐ and the focus goes to the open list, never to nothing", p.d.activeElement === p.$("#commons-root .ccol-tab[aria-current]"), p.d.activeElement.outerHTML.slice(0, 120));
  p.w.close();
  p = await at("#commons/lists/courses", { in: true });
  await p.go("#commons/bar/programs");
  check("(L) ⭐ the bar opens over the list in hand", /^Programs/.test(openTab(p)) && /^Courses/.test(txt(p.$(".ccol-tab[aria-current]"))), txt(p.$(".ccol-tab[aria-current]")));
  await p.press(p.$$("#commons-root .ccol-tab").filter((b) => /^Credentials/.test(txt(b)))[0]);
  check("(L) ⭐ another list opens beneath the bar, and the bar stays", /^Programs/.test(openTab(p)) && /^Credentials/.test(txt(p.$(".ccol-tab[aria-current]"))), openTab(p) + " / " + txt(p.$(".ccol-tab[aria-current]")));
  const shut = p.$$("#cmf-cview button").filter((b) => txt(b) === "Close")[0];
  shut.focus(); await p.press(shut);
  check("(C) ⭐ Close takes the bar away and puts the open list's address back", !p.$("#cmf-cview") && p.hash() === "#commons/lists/credentials", p.hash());
  check("(C) and the focus goes to the open list", p.d.activeElement === p.$("#commons-root .ccol-tab[aria-current]"), p.d.activeElement.outerHTML.slice(0, 120));
  /* A press on a link that opens the bar (AI Assist's "Open the view"), the focus with it; COBIx's review of #5500. */
  await p.go("#commons/lists/assist"); await p.press(p.$("#ccol-ai-park-b"));
  const follow = async () => { const a = p.$('#ccol-ai-park a[href="#commons/bar/outlines"]'); a.focus(); const same = a.getAttribute("href") === p.hash(); await p.press(a); if (!same && p.hash() !== a.getAttribute("href")) await p.go(a.getAttribute("href")); return a; };
  const viaLink = await follow(), tabOn = () => p.d.activeElement.id;
  check("(C) ⭐ a link that opens the bar puts the focus on the bar's open tab", !!p.$("#cmf-cview") && tabOn() === "cmf-cview-tab-outlines", tabOn() || p.d.activeElement.outerHTML.slice(0, 100));
  await follow();
  check("(C) ⭐ and pressed again with the bar open on it, it goes there again", tabOn() === "cmf-cview-tab-outlines", tabOn() || p.d.activeElement.outerHTML.slice(0, 100));
  await p.press(p.$$("#cmf-cview button").filter((b) => txt(b) === "Close")[0]);
  check("(C) and Close gives the focus back to the link", !p.$("#cmf-cview") && p.d.activeElement === viaLink, p.d.activeElement.outerHTML.slice(0, 120));
  await p.go("#commons/lists/credentials");
  await p.go("#commons/bar/colleges");
  check("(C) an address the page did not follow from a link takes no focus", !!p.$("#cmf-cview") && !/^cmf-cview-tab-/.test(tabOn()), tabOn());
  await p.go("#commons/lists/credentials");   /* Back is an address change the page did not write */
  check("(C) browser Back takes the bar away", !p.$("#cmf-cview") && cc(p), p.hash());

  /* (F) */
  await p.press("#ccol-ai-open");
  const on = () => (p.d.activeElement || {}).id || "none", work = p.$$("#ccol-desk a, #ccol-desk button").filter((b) => txt(b) === "Work it here")[0];
  work.focus(); await p.press(work);
  check("(F) ⭐ Work it here opens the job and lands on its heading", /^#commons\/lists\/[a-z]+\/job\//.test(p.hash()) && on() === "ccol-desk-h", p.hash() + " " + on());
  p.$("#ccol-desk-close").focus(); await p.press("#ccol-desk-close");
  check("(F) ⭐ Close goes back to AI Assist, and a later read leaves it there", on() === "ccol-ai-open", on());

  /* (R) */
  await p.go("#commons/bar/colleges");
  const box = p.$("#cmf-cview"), before = p.asked.filter((u) => /commons_data\.json/.test(u)).length;
  p.w.CPL_COMMONS.again(); await M.settle(120);
  check("(R) again() draws an open bar anew from fresh files", p.$("#cmf-cview") && p.$("#cmf-cview") !== box && p.asked.filter((u) => /commons_data\.json/.test(u)).length > before && /^Colleges/.test(openTab(p)), before);
  p.w.close();

  /* (O) */
  p = await at("#commons");
  check("(O) ⭐ signed out: the name, the Phase 1 bar and every card", cc(p) && p.$$(".ccol-phase-part").length === 2, p.$$(".ccol-phase-part").length);
  check("(O) ⭐ the lock stands in the list's place", !!p.$("#commons-root [data-tp-locked]") && !p.$("#commons-root .ccol-table"), txt(p.$("#commons-root")).slice(-200));
  await p.press("#ccol-ai-open");
  check("(O) AI Assist opens with its jobs and their prompts", p.$$("#ccol-ai [data-prompt]").length > 0, txt(p.$("#ccol-ai")).slice(0, 120));
  for (const l of LISTS) await p.go("#commons/lists/" + l);
  check("(O) ⭐ no list is read while signed out", live(p).length === 0, live(p).slice(0, 3).join(" "));
  const files = p.asked.length;
  await p.press("#ccol-refresh");
  check("(R) ⭐ Refresh reads the page's figures again, and still no list", p.asked.length > files && /priority_items\.json/.test(p.asked.slice(files).join(" ")) && live(p).length === 0, p.asked.slice(files).join(" ").slice(0, 200));

  /* (G) */
  await p.go("#commons/lists/courses"); const g1 = txt(p.$("#ccol-goal")); await p.go("#commons/lists/subjects"); const g2 = txt(p.$("#ccol-goal"));
  check("(G) ⭐ the open list's goal shows, and follows the list", g1.length > 30 && g2.length > 30 && g1 !== g2, g1 + " | " + g2);
  check("(G) no goal calls a row settled (Sam, 2026-12-18: curated)", Object.values(file("kb/reference/commons_card_goals.json").cards).every((c) => !/\bsettled\b/i.test(c.goal)), "kb/reference/commons_card_goals.json");

  /* (S) */
  await p.go("#commons/lists/credentials/" + encodeURIComponent("ASE A5: Brakes"));
  p.w.localStorage.setItem("cpl_team_pass", "phrase"); await p.say("cpl-team-pass-unlocked");
  const box1 = () => (p.$("#commons-root input[type=search]") || {}).value;
  check("(S) ⭐ signing in keeps the credential the address named", box1() === "ASE A5: Brakes" && live(p).length > 0, box1());
  await p.say("cpl-session-changed");
  check("(S) and so does a renewed sign-in", box1() === "ASE A5: Brakes" && p.hash() === "#commons/lists/credentials/ASE%20A5%3A%20Brakes", box1() + " " + p.hash());
  /* A renewal is the lists' own to redraw: the tab starts nothing a second time and never blanks the page (COBIx, #5496). */
  const L = p.w.CPL_CANONICAL_LISTS, boot = L.boot, got = { n: 0 }; let blank = 0;
  L.boot = function (root, tab, opts) { got.n += 1; got.tab = tab; got.noted = opts.noted; return boot.apply(this, arguments); };
  const eye = new p.w.MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((x) => { if (x.nodeType === 3) blank += 1; })));
  eye.observe(p.$("#commons-root"), { childList: true });
  await p.say("cpl-session-changed"); eye.disconnect();
  check("(S) ⭐ a renewed sign-in redraws the lists once, with no blank page between", got.n === 0 && blank === 0, got.n + " starts, " + blank + " blanks");
  /* The page reports an address it wrote itself (a row opened by a link inside it) in its encoded form; the next visit must read it as words. */
  await p.go("#dashboard"); await p.go("#commons/lists/credentials");
  const own = "#commons/lists/credentials/ASE%20A6%3A%20Electrical%2FElectronic";
  got.noted(own); await p.go("#commons/details/decisions"); await p.go("#commons/bar/colleges"); L.boot = boot;   /* the record takes the lists' place, so they start again */
  check("(S) ⭐ and an address the page wrote itself comes back as its words, beneath the bar", got.tab === "credentials/ASE A6: Electrical/Electronic", got.tab);
  const S = { who: null };
  p.w.CPL_SESSION = Object.assign(p.w.CPL_SESSION || {}, { get: () => S.who, isFresh: () => true, authHeaders: (x) => x || {}, ensureFresh: () => Promise.resolve(null) });
  await p.go("#commons/bar/colleges");
  await p.go("#commons/bar/colleges/college/" + p.$$("#cmf-cview-pick option").map((x) => x.value).filter(Boolean)[0] + "/handover");
  const pane = () => p.$("#cmn-over .cho-box"), form = () => p.$("#cmn-over .cho-box .cho-drop");
  const cdd = p.$("#tab-commons");
  check("(B) ⭐ a college's panel takes its room from the lists and the bar", cdd.classList.contains("cmf-cdd-beside") && css(p).indexOf(".cmf-cdd-beside .ccol, .cmf-cdd-beside #cmn-over .cmf-cview { margin-right:") > 0, cdd.className);
  check("(S) a college's hand-over opens in the bar, signed out with no form", !!pane() && !form(), p.hash() + " " + txt(p.$("#cdd-panel")).slice(0, 100));
  S.who = { email: "reviewer@example.org", access_token: "t" }; await p.say("cpl-session-changed");
  check("(S) ⭐ signing in brings its form", !!form(), txt(pane()).slice(0, 120));
  const note = p.$("#cmn-over .cho-box textarea");
  if (note) note.value = "typed and not yet saved";
  S.who = { email: "reviewer@example.org", access_token: "t2" }; await p.say("cpl-session-changed");
  check("(S) ⭐ a renewed sign-in keeps what was typed", !!note && p.$("#cmn-over .cho-box textarea") === note && note.value === "typed and not yet saved", note ? "drawn again" : "no note box");
  S.who = null; await p.say("cpl-session-changed");
  check("(S) signing out takes the form away", !!pane() && !form(), "still there");
  await p.go("#commons/lists/credentials");
  check("(B) and gives it back when the bar goes", !cdd.classList.contains("cmf-cdd-beside"), cdd.className);
  p.w.close();

  console.log((n - bad) + "/" + n + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
