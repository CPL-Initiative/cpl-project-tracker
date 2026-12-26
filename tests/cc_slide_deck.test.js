/* College Collections as slides (Sam, 2026-12-26: "add a slide deck button to a deck based on all this. start with vision and basics and move progressively to
 * technical"). Fails when the header or a drawing loses the word, when a slide has no address or a sent link opens another one, when the order leaves
 * vision-first, when a slide's words or figures stop being the page's own, when a missing file of figures leaves an empty slide, when paper loses a slide or
 * prints a button, when an internal name reaches a slide, or when a title opens on a question word.
 */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const M = require(path.join(ROOT, "scripts", "cc_link_map.js"));
let n = 0, bad = 0;
const check = (name, ok, got) => { n += 1; if (!ok) bad += 1; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(got === undefined ? null : got).slice(0, 300) + "]")); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await wait(30); } return !!f(); };
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");
const file = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

(async () => {
  const P = M.page(ROOT, "all"), w = P.w, d = w.document, was = w.fetch;
  const FIGS = { schema: 1, counted_at: "2026-12-26T18:00:00Z", rows: [{ id: "colleges", n: 118, says: "colleges with catalogs" }, { id: "links", n: 313710, says: "connections" }, { id: "gone", says: "no count" }] };
  const answer = (r) => { w.fetch = (u) => (String(u).indexOf("how_numbers") < 0 ? was(u) : Promise.resolve(r)); };
  answer({ ok: true, json: () => Promise.resolve(FIGS) });
  await M.go(P, "#commons"); await until(() => d.querySelector("#ccol-deck-open"), 20000);
  const word = () => d.getElementById("ccol-deck-open"), deck = () => d.getElementById("commons-deck"), title = () => txt(d.getElementById("commons-deck-h")), at = () => txt(d.getElementById("commons-deck-n")), body = () => txt(deck() && deck().querySelector(".deck-slide"));
  const key = (k) => deck().dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  check("(1) ⭐ the header carries the words Slide deck beside Procedures, as a button that opens a dialog", !!word() && word().tagName === "BUTTON" && txt(word()) === "Slide deck" && word().getAttribute("aria-haspopup") === "dialog" && word().previousElementSibling === d.getElementById("ccol-how-open"), word() && word().outerHTML);
  check("(1) neither file is read until it is asked for", !w.CPL_COMMONS_DECK);
  ["commons_how.js", "commons_deck.js"].forEach((f) => w.eval(file(f)));   /* a page with no script loader reads the files here */
  word().click(); await until(deck, 5000);
  check("(2) ⭐ it opens a dialog named by its slide, inside the Commons, with the focus on the title", !!deck() && deck().tagName === "DIALOG" && !!deck().closest("#tab-commons") && deck().getAttribute("aria-labelledby") === "commons-deck-h" && title() === "College Collections" && d.activeElement.id === "commons-deck-h", [title(), d.activeElement && d.activeElement.id]);
  check("(2) ⭐ it has an address of its own while it is open", w.location.hash === "#commons/lists/slides", w.location.hash);
  const N = Number((/of (\d+)$/.exec(at()) || [])[1]), H = w.CPL_COMMONS_HOW, titles = [], texts = [], hashes = [];
  for (let i = 1; i <= N; i++) { titles.push(title()); texts.push(body()); hashes.push(w.location.hash); if (i === 1) check("(3) the first slide has nothing before it", d.getElementById("commons-deck-prev").disabled && !d.getElementById("commons-deck-next").disabled); key("ArrowRight"); await wait(5); }
  check("(3) ⭐ the arrow keys walk every slide and stop at the last, each at its own address", N > 12 && new Set(titles).size === N && at() === "Slide " + N + " of " + N && d.getElementById("commons-deck-next").disabled && hashes.every((h, i) => h === "#commons/lists/slides" + (i ? "/" + (i + 1) : "")), [N, at(), hashes.slice(0, 3)]);
  const order = ["College Collections", "College Collections Vision 2030", "The people building it", "Programs, courses and learning outcomes", "Seven steps from college record to shared answer", "Security", "Data governance", "Database schema", "Supporting services"].map((t) => titles.indexOf(t));
  check("(4) ⭐ the vision comes first, then the people and what is collected, and the technical comes last", order.every((x, i) => x >= 0 && (!i || x > order[i - 1])), titles);
  const on = (t) => texts[titles.indexOf(t)] || "";
  check("(5) ⭐ the steps, the supports, the bands and the tables are the drawings' own words", H.STAGES.every((s) => on("Seven steps from college record to shared answer").indexOf(s.line) > 0 && on("Seven steps from college record to shared answer").indexOf(s.who) > 0)
    && H.SUPPORTS.every((s) => s.steps.every((y) => on(s.name).indexOf(y[0]) >= 0 && on(s.name).indexOf(y[1]) > 0)) && H.BANDS.filter((b) => b.id !== "gaps").every((b) => b.steps.every((y) => on(b.name).indexOf(y[1]) > 0))
    && H.GROUPS.every((g) => g.tables.every((t) => on("Database schema").indexOf(t.t) > 0)), titles);
  const own = file("commons_canonical_lists.js"), lead = /var VISION = \{[\s\S]*?lead: "([^"]+)"/.exec(own)[1], said = [...own.matchAll(/^ {6}mission: "([^"]+)"/gm)].map((m) => m[1]), cards = on("Programs, courses and learning outcomes") + on("Credentials, credit and partners");
  check("(5) ⭐ the vision and each card's line are the page's own words", on("College Collections Vision 2030").indexOf(lead) >= 0 && said.length > 9 && said.every((m) => cards.indexOf(m) > 0), said.filter((m) => cards.indexOf(m) < 0));
  check("(6) ⭐ the figures come from the file counted at publish, with its date, and one with no count is left out", /118 ?colleges with catalogs/.test(on("Key figures")) && /313,710 ?connections/.test(on("Key figures")) && on("Key figures").indexOf("December 26, 2026") > 0 && on("Key figures").indexOf("no count") < 0, on("Key figures"));
  const all = titles.concat(texts).join(" "), inside = /.{0,24}(\bSky\b|cobix|\bS\d{3}\b).{0,12}/i.exec(all);
  check("(7) ⭐ no internal name reaches a slide, and no title opens on a question word", !inside && titles.every((t) => !/^(how|what|where|when|why|who|which)\b/i.test(t)), [inside && inside[0], titles]);
  key("Home"); check("(3) Home and End reach the first and the last", at().indexOf("Slide 1 of") === 0 && (key("End"), at().indexOf("Slide " + N + " of") === 0), at());
  key("Home"); d.getElementById("commons-deck-next").click(); check("(3) Next moves on, and the address follows", at().indexOf("Slide 2 of") === 0 && w.location.hash === "#commons/lists/slides/2", [at(), w.location.hash]);
  d.getElementById("commons-deck-close").click(); await until(() => !deck(), 2000);
  check("(8) ⭐ Close takes it away, gives the address back and the focus back to the word", !deck() && w.location.hash.indexOf("slides") < 0 && d.activeElement && d.activeElement.id === "ccol-deck-open", [w.location.hash, d.activeElement && d.activeElement.id]);
  const steps = titles.indexOf("Seven steps from college record to shared answer") + 1, base = titles.indexOf("Database schema") + 1;
  await M.go(P, "#commons/lists/slides/" + steps); await until(deck, 8000);
  check("(9) ⭐ a link to one slide opens at that slide", title() === titles[steps - 1] && w.location.hash === "#commons/lists/slides/" + steps, [title(), w.location.hash]);
  await M.go(P, "#commons/lists/slides/3"); await until(() => at().indexOf("Slide 3 of") === 0, 3000);
  check("(9) ⭐ with the slides open, a link to another slide turns to it", at().indexOf("Slide 3 of") === 0 && d.querySelectorAll("#commons-deck").length === 1, at());
  await M.go(P, "#commons/lists/slides/999"); await wait(60); check("(9) an address past the end stops at the last slide", at() === "Slide " + N + " of " + N, at());
  await M.go(P, "#commons/lists/slides/" + base); await wait(60); deck().querySelector("[data-draw]").click(); await until(() => d.getElementById("commons-how"), 5000);
  check("(10) ⭐ the schema slide leads to the drawing itself, and the slides are put away", !deck() && !!d.getElementById("commons-how") && !d.getElementById("how-v-database").hidden && w.location.hash === "#commons/lists/procedures/database", w.location.hash);
  const back = d.getElementById("how-deck"); if (back) back.click(); await until(deck, 5000);
  check("(10) ⭐ and the drawing leads to the slides", !!back && txt(back) === "Slide deck" && !!deck() && !d.getElementById("commons-how") && w.location.hash === "#commons/lists/slides", w.location.hash);
  let printed = null; w.print = () => { const p = d.getElementById("commons-deck-print"); printed = p && { pages: [...p.querySelectorAll(".deck-page h3")].map(txt), buttons: p.querySelectorAll("button").length, hidden: p.getAttribute("aria-hidden"), on: d.documentElement.classList.contains("deck-prints"), style: [...p.style].join(" ") }; };
  d.getElementById("commons-deck-print-go").click();
  check("(11) ⭐ paper carries every slide, one to a page, with no button on it", !!printed && printed.pages.join("|") === titles.join("|") && printed.buttons === 0 && printed.hidden === "true" && printed.on, printed);
  check("(11) ⭐ the pages carry the yellow and the light's own colors, and paper never takes the phone's layout", /--cmn-sun-beam/.test(printed && printed.style || "") && !/@media \(max-width/.test(d.getElementById("commons-deck-css").textContent), printed && printed.style);
  w.dispatchEvent(new w.Event("afterprint")); check("(11) and the page is as it was once the print window closes", !d.getElementById("commons-deck-print") && !d.documentElement.classList.contains("deck-prints"));
  await M.go(P, "#activities"); await until(() => !deck(), 3000);
  check("(12) ⭐ another tab puts the slides away, and its own address stands", !deck() && w.location.hash.indexOf("#activities") === 0, w.location.hash);
  answer({ ok: false, status: 404 });   /* the file is built at publish: a page served without it leaves the slide out */
  await M.go(P, "#commons/lists/slides"); await until(deck, 8000);
  check("(6) ⭐ with no file of figures the slide is left out, never shown empty", !!deck() && at() === "Slide 1 of " + (N - 1), at());
  await M.go(P, "#commons/lists/subjects"); await wait(60); check("(12) Back, or another address, puts it away", !deck());
  const css = txt(d.getElementById("commons-deck-css"));
  check("(13) ⭐ no color is typed in, and nothing moves for a reader who asks for less motion", css && !/#[0-9a-f]{3,8}\b/i.test(css.replace(/#000\b/g, "")) && /prefers-reduced-motion:reduce\)\{\.deck-gone i\{transition:none/.test(css), css.slice(0, 80));
  check("(13) the site publishes the file", /^publish commons_deck\.js$/m.test(file(".github/pages_allowlist.txt")));
  w.fetch = was; console.log((n - bad) + "/" + n + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL the test stopped: " + (e && e.stack || e)); process.exit(1); });
