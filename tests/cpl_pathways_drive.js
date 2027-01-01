// Drives CPL Pathways the way a reader does in its new format (Sam, 2026-11-06: "Require college first"): choose the
// college in the College select, then press a program's title in that college's List (commons_list.js). Shared by the
// CPL Pathways tests; not a test itself (tests/run.js runs *.test.js only).
const fs = require("fs");
const LIST = fs.readFileSync("commons_list.js", "utf8");

// The List engine, as the tab's boot loads it (CPL_TABS.loadScript("commons_list.js")); the tests' loaders stub it.
function withList(w) { if (!w.CPL_COMMONS_LIST) w.eval(LIST); }
// A pathway’s page (cpl_pathways_way.js), its certifications, its courses, Get credit, the list to take along and Request
// Adopt, on the shared frame. With these alone the tab opens on its List.
const PAGE = ["cpl_pathways_frame.js", "cpl_pathways_schools.js", "cpl_pathways_say.js", "cpl_pathways_way.js", "cpl_pathways_certs.js", "cpl_pathways_course.js", "cpl_pathways_list.js", "cpl_pathways_sent.js"];
function withPage(w) { PAGE.forEach((f) => { w.eval(fs.readFileSync(f, "utf8")); }); }
// The front page, Sierra's guide, the search and a college's page too, as the tab's boot loads them. A test that leaves
// them out sees the tab a reader gets where they did not load.
const VIEWS = PAGE.concat(["cpl_pathways_front.js", "cpl_pathways_guide.js", "cpl_pathways_search.js", "cpl_pathways_college.js", "cpl_pathways_mine.js", "cpl_pathways_credential.js", "cpl_pathways_school.js"]);
function withViews(w) { VIEWS.forEach((f) => { w.eval(fs.readFileSync(f, "utf8")); }); }
// A program's page, by the parts a reader sees.
const pageParts = (root) => ({
  title: (root.querySelector(".cplpf-title, .cplpy-bare h2") || { textContent: "" }).textContent,
  lead: (root.querySelector(".cplpf-lead, .cplpy-bare p") || { textContent: "" }).textContent,
  stops: Array.from(root.querySelectorAll(".cplpy-path .cplpy-at")),
  stop: (root.querySelector(".cplpy-path [aria-current]") || { textContent: "" }).textContent,
  heading: (root.querySelector(".cplpy-main h3") || { textContent: "" }).textContent,
  says: (root.querySelector(".cplpy-main .cplpf-big") || { textContent: "" }).textContent,
  groups: Array.from(root.querySelectorAll(".cplpy-main h4.cplpf-h3")).filter((h) => !h.closest("details, [hidden]")).map((h) => h.textContent),
  tiles: Array.from(root.querySelectorAll(".cplpy-main .cplpw-rtile")),
});
function colSelect(root) { return root.querySelector("select.cplpw-colsel"); }
function chooseCollege(w, root, college) {
  const s = colSelect(root);
  if (!s) return false;
  s.value = college;
  s.dispatchEvent(new w.Event("change", { bubbles: true }));
  return s.value === college;
}
function titleButtons(root) { return Array.from(root.querySelectorAll("#cplpw-list button.cplpwl-open")); }
function listTitles(root) { return titleButtons(root).map((b) => b.textContent); }
// college null: press the title in the List already on screen.
function openPathway(w, root, college, title) {
  if (college != null && !chooseCollege(w, root, college)) return false;
  const b = titleButtons(root).find((x) => x.textContent === title);
  if (!b) return false;
  b.dispatchEvent(new w.Event("click", { bubbles: true }));
  return true;
}
// The way back to the List: the row over a hand-drawn page, or the college on the trail over a program's.
function back(w, root) {
  const trail = Array.from(root.querySelectorAll(".cplpf-trail button"));
  const b = root.querySelector("button.cplpw-back") || trail[trail.length - 1];
  if (!b) return false;
  b.dispatchEvent(new w.Event("click", { bubbles: true }));
  return true;
}
const press = (w, n) => n.dispatchEvent(new w.Event("click", { bubbles: true }));
// Every course card of a program, each option of a choice opened in turn. A general education area is no course.
function allCards(w, root) {
  const out = [], of = (n) => Array.from(n.querySelectorAll("li.cplpw-rtile")).filter((t) => t.querySelector("button.cplpw-rcode"));
  of(root.querySelector(".cplpy-main")).forEach((t) => { if (!t.closest(".cplpy-pick + div")) out.push(t); });
  root.querySelectorAll(".cplpy-main .cplpy-pick:not(.cplpy-with)").forEach((row) => {
    Array.from(row.querySelectorAll("button")).forEach((b) => { press(w, b); out.push(...of(row.nextElementSibling)); });
  });
  return out;
}
// One course's card on the page, its option opened where it stands in one.
function cardOf(w, root, code) {
  const find = () => Array.from(root.querySelectorAll(".cplpy-main li.cplpw-rtile")).find((t) => t.getAttribute("data-code") === code) || null;
  if (find()) return find();
  for (const b of root.querySelectorAll(".cplpy-main .cplpy-pick:not(.cplpy-with) button")) { press(w, b); if (find()) return find(); }
  return null;
}
/* Whether a browser shows an element, by the page's own rules. jsdom hides everything marked hidden; in a browser a rule
   that sets display (a grid, say) shows it again, unless one at least as strong hides what is marked. */
function shown(w, node) {
  let best = null, n = 0;
  [...w.document.styleSheets].forEach((sheet) => [...sheet.cssRules].forEach((r) => {
    if (!r.selectorText || !r.style || !r.style.display) return;
    r.selectorText.split(/,(?![^(]*\))/).forEach((sel) => {
      try { if (!node.matches(sel)) return; } catch (e) { return; }
      const bare = sel.replace(/:not\(([^)]*)\)/g, " $1 ").replace(/::[\w-]+/g, ""), count = (x) => (bare.match(x) || []).length;
      const rank = [r.style.getPropertyPriority("display") ? 1 : 0, count(/#[\w-]+/g), count(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g), count(/(^|[\s>+~])[a-z][\w-]*/gi), n++];
      const i = best ? rank.findIndex((x, k) => x !== best.rank[k]) : 0;
      if (!best || rank[i] > best.rank[i]) best = { rank, display: r.style.display };
    });
  }));
  return best ? best.display !== "none" : !node.hidden;
}

module.exports = { press, allCards, cardOf,  withList, withPage, pageParts, withViews, VIEWS, colSelect, chooseCollege, titleButtons, listTitles, openPathway, back, shown };
