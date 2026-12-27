/* What each card of College Collections is for, on hover, and the Vision Statement after the subtitle.

   Sam, 2026-12-26: "give a hover over with our mission/goal statement for each card. Add a "Vision Statement" after the subtitle ... that opens
   a popup to show a brief vision statement for the whole moonshot endeavor." Its purpose: "I want to build a sense of hope in place of defeatist
   attitude that can pervade", with "the limelight on others, not on the CPL Initiative".

   The failures this guards: a card with no line; a line only a mouse can reach; a panel that cannot be put away or that outlives its card; a
   popup that traps the keyboard, loses its place, or prints a figure somebody typed.

   node tests/cc_vision_and_missions.test.js */
"use strict";
const path = require("path"), ROOT = path.resolve(__dirname, ".."), M = require(path.join(ROOT, "scripts/cc_link_map.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + why + "]")); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 6000); while (!fn() && Date.now() < end) await wait(40); return !!fn(); }

(async function () {
  const P = M.page(ROOT, "all"), w = P.w, d = w.document, $ = (q) => d.querySelector(q), $$ = (q) => Array.from(d.querySelectorAll(q));
  w.location.hash = "#commons";
  await until(() => $$("#commons-root .ccol-tab").length >= 13, 15000);
  await M.settle(300);
  const own = w.Element.prototype.matches;   /* jsdom does not know :focus-visible; here every focus comes from the keyboard */
  w.Element.prototype.matches = function (q) { return own.call(this, q.replace(":focus-visible", "")); };
  const card = (k) => $('.ccol-lc[data-list="' + k + '"]'), panel = () => $("#ccol-why"), shown = () => !!panel() && !panel().hidden;
  const fire = (el, type, o) => el.dispatchEvent(Object.assign(new w.MouseEvent(type, { bubbles: true, cancelable: true, relatedTarget: (o || {}).from || null }), { pointerType: (o || {}).touch ? "touch" : "mouse" }));

  /* (1) Every card has its line, and a person who cannot use a mouse gets it. */
  const cards = $$(".ccol-lc"), keys = cards.map((li) => li.getAttribute("data-list")), line = {};
  keys.forEach((k) => { const b = card(k).querySelector(".ccol-tab"); line[k] = txt(d.getElementById(b.getAttribute("aria-describedby"))); });
  check("(1) ⭐ Credit Recs speaks for every exhibit, never for ACE's alone (Sam, 2026-12-26)", /^Credit recommendations \(CRs\), the course credits each exhibit merits/.test(line.crs) && !/\bACE\b|American Council/.test(line.crs), line.crs);
  check("(1) ⭐ every card has a line that says what it is for, tied to its title for a screen reader", keys.length >= 13 && keys.every((k) => line[k].length > 40), keys.filter((k) => !(line[k].length > 40)));
  const HIS = "Local course outlines of record (CORs) aligned as equivalent courses to support recommended adoption and credit throughout the system";
  check("(1) \u2b50 the Courses card carries Sam's own line, word for word", line.courses === HIS, line.courses);
  const form = (t) => /^[A-Z][^.]*[^.\s]$/.test(t) && / to support /.test(t) && t.split(" ").length <= 26;
  check("(1) \u2b50 every line takes the form of his: what it is, what is done with it, what that supports, in at most 26 words; no two are alike", new Set(Object.values(line)).size === keys.length && keys.every((k) => form(line[k])), keys.filter((k) => !form(line[k])));
  check("(1) no line names an internal id or a person", !/M-ID|kb\/|COBIx|\bSky\b|\bSam\b/.test(Object.values(line).join(" ")));

  const above = $(".ccol-for"), css = $$("style").map((x) => x.textContent).join("\n"), chosen = $('.ccol-tab[aria-current="true"]');
  check("(1) the open card's line stands above its list where nothing hovers, and only there", !!above && txt(above) === line[chosen.closest(".ccol-lc").getAttribute("data-list")] && css.indexOf(".ccol-for{display:none;}@media (hover:none){.ccol-for:not(:empty){display:block;}}") >= 0, txt(above));

  /* (2) A mouse that rests on a card brings its line; a mouse that only passes does not. */
  const other = keys.filter((k) => k !== "courses")[0];
  fire(card("courses"), "pointerover"); await wait(120);
  check("(2) a mouse that only passes over brings nothing", !shown());
  await until(shown, 2000);
  check("(2) ⭐ a mouse that rests on a card brings that card's line", shown() && txt(panel()) === line.courses, txt(panel()));
  fire(card(other), "pointerover", { from: card("courses") }); await until(() => shown() && txt(panel()) === line[other], 2000);
  check("(2) ⭐ the next card brings its own line in its place", shown() && txt(panel()) === line[other], txt(panel()));
  fire(card(other), "pointerout", { from: panel() }); fire(panel(), "pointerenter"); await wait(260);
  check("(2) ⭐ it stays while the mouse is on it", shown());
  fire(panel(), "pointerleave"); await wait(20);
  check("(2) it goes when the mouse leaves it", !shown());
  fire(card("courses"), "pointerover", { touch: true }); await wait(600);
  check("(2) a finger brings no panel over the list", !shown());

  /* (3) The keyboard brings it at once, and Escape puts it away without closing anything else. */
  const tab = card("courses").querySelector(".ccol-tab");
  tab.focus(); await until(shown, 1500);
  check("(3) ⭐ reaching a card by keyboard brings its line", shown() && txt(panel()) === line.courses, txt(panel()));
  let passed = 0; d.addEventListener("keydown", () => { passed++; });
  const esc = () => d.activeElement.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  esc();
  check("(3) ⭐ Escape puts it away, keeps the focus where it was, and closes nothing else", !shown() && d.activeElement === tab && passed === 0, [shown(), passed]);
  esc();
  check("(3) with no panel open, Escape is the page's again", passed === 1, passed);
  tab.focus(); tab.blur(); await wait(60);
  check("(3) leaving the card puts it away", !shown());

  /* (4) The Vision Statement: a word after the subtitle opens it, and it lets go. */
  const word = $("#ccol-vision-open"), open = () => $("#ccol-vision");
  check("(4) ⭐ the word stands after the subtitle, in the same sentence line", !!word && word.tagName === "BUTTON" && txt(word) === "Vision Statement" && /everywhere\. Vision Statement$/.test(txt(word.parentNode)), txt(word && word.parentNode));
  word.click(); await wait(30);
  const words = (e) => { const t = [], k = d.createTreeWalker(e, 4); while (k.nextNode()) t.push(k.currentNode.nodeValue); return t.join(" ").replace(/\s+/g, " "); };   /* joined with a space, so a name at the start of a line still stands alone */
  const said = words(open());
  check("(4) ⭐ it opens a dialog with a name", !!open() && open().tagName === "DIALOG" && open().hasAttribute("open") && txt(d.getElementById(open().getAttribute("aria-labelledby"))) === "Vision Statement");
  check("(4) ⭐ the limelight is on others: committees, COCI, the Program Pathways Mapper, the California Virtual Campus, CPL teams and the schools", ["curriculum committees", "COCI", "Program Pathways Mapper", "California Virtual Campus", "College CPL teams", "Adult schools", "high schools", "noncredit"].every((x) => said.indexOf(x) >= 0) && !/CPL Initiative/.test(said), said.slice(0, 200));
  const vq = (q) => open().querySelector(q), vqa = (q) => [].slice.call(open().querySelectorAll(q));
  check("(4) ⭐ it leads with 2030 and follows with the work underway (Sam, 2026-12-26)", vqa("h4").map(txt).join(" | ") === "Looking ahead to 2030 | The work underway" && /^Clear and connected pathways at every college/.test(txt(vq("section p"))), [vqa("h4").map(txt), txt(vq("section p"))]);
  check("(4) ⭐ the look ahead is his: one-stop access from exploration to credit optimization and transfer, career attainment, and employers", ["one-stop access", "from exploration to application to credit optimization and transfer", "career attainment", "jumpstart, savings and respect", "hiring is informed by skills", "AI and mechanization"].every((x) => txt(vq("section")).indexOf(x) >= 0), txt(vq("section")));
  const beacon = vqa("a");
  check("(4) ⭐ the one typed figure carries its source: Beacon Economics' estimate, linked to the study", beacon.length === 1 && txt(beacon[0]) === "Beacon Economics" && /Expected-Economic-Benefits-of-CPL-in-California\.pdf$/.test(beacon[0].href) && beacon[0].target === "_blank" && /noopener/.test(beacon[0].rel) && /Beacon Economics estimates that nearly 6\.5 million working Californians/.test(said), beacon.map((a) => a.outerHTML));
  check("(4) ⭐ Close stays in sight while the words scroll", !!vq(".ccol-vision-body") && vq(".ccol-vision-body").tabIndex === 0 && !vqa(".ccol-vision-body button").length && txt(vq(".ccol-vision-top button")) === "Close");
  check("(4) it is brief: at most 260 words", said.split(" ").length <= 260, said.split(" ").length);
  check("(4) it stands in the Commons' own colors, outside the part that repaints", !!open().closest("#tab-commons") && !$("#commons-root").contains(open()));
  [].filter.call(open().querySelectorAll("button"), (b) => txt(b) === "Close")[0].click(); await wait(30);
  check("(4) ⭐ Close takes it away and gives the focus back to the word", !open() && d.activeElement === $("#ccol-vision-open"));
  $("#ccol-vision-open").click(); $("#ccol-vision-open").click(); await wait(30);
  check("(4) pressing twice leaves one", $$("#ccol-vision").length === 1);
  open().dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(30);
  check("(4) a press outside it closes it", !open());

  /* (5) The last line carries the counts of the last publish, the same for everyone (Sam, 2026-12-26). With no file there, no count is printed. */
  const was = w.fetch, file = (got) => { w.fetch = (u, x) => (String(u).indexOf("deck_numbers") < 0 ? was(u, x) : Promise.resolve(got ? { ok: true, json: () => Promise.resolve(got) } : { ok: false, status: 404 })); };
  const figures = async () => { $("#ccol-vision-open").click(); await new Promise((r) => setTimeout(r, 60)); const t = txt(open()); open().dispatchEvent(new w.MouseEvent("click", { bubbles: true })); return t; };
  const pairs = [{ id: "programs", raw: 20282, n: 18693 }, { id: "courses", raw: 141738, n: 16474 }, { id: "slos", raw: 274352, n: 223665 }];
  file(null); const none = await figures();
  check("(5) ⭐ with no counts published, no figure of ours is printed: the year and the study's estimate are the only numbers", (none.match(/\d[\d,.]*\d/g) || []).join() === "2030,6.5" && /for everyone to see and use\.$/.test(none), none.match(/\d[\d,.]*\d/g));
  file({ schema: 1, pairs: pairs.slice(0, 2) }); check("(5) ⭐ nor while one of the three is missing", /for everyone to see and use\.$/.test(await figures()));
  file({ schema: 1, pairs }); const full = await figures();
  check("(5) ⭐ published, they are the file's own, and a visitor with no sign-in reads them too", full.indexOf("for everyone to see and use: 18,693 programs, 16,474 common courses and 274,352 learning outcomes written by local faculty") > 0 && !/\d\+/.test(full), full.slice(-260));

  console.log((n - bad) + "/" + n + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
