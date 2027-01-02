// The MAP pointer shows the next step on CPL Pathways (cpl_pathways_frame.js, point; Sam, 2027-01-01: "should we have our
// little crimson map directional pointer friend playfully prompt for it? and anywhere else user needs to take a next step?").
//   (a) it opens beside Choose your view, after passing each of the three choices, and words say the same
//   (b) a choice under the mouse or the keyboard draws it near; it goes back to the words after, and not between two choices
//   (c) the next step is the search bar; a typed letter sends it away, and it does not come back
//   (d) one smooth sweep with no hop ("it hops pretty quickly...maybe smooth it out a bit"), under five seconds of motion, and
//       none for a reader who asked for less
//   (e) one at a time, never read aloud, never in the way of a press
//   (f) for a college's own reader the next step is the college, since a search waits for it: the pointer stands by the words
//       Choose your college until one is picked, here or on another page, and it does not come back in that visit
//   (g) it goes there in one smooth flight from where it stood, and stands still at once for a reader who asked for less
//   (h) where the page does not wait for a college it is never at the list: a student, a partner, a list of every college
// Run from repo root: `npm test` (or `node tests/cpl_pathways_pointer.test.js`).
const fs = require("fs"), V = require("./cpl_pathways_views_page.js"), txt = V.txt, results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const SRC = fs.readFileSync("cpl_pathways_frame.js", "utf8");
// A page with a layout: each choice 300px wide on one row, the words above them, the bar below with the college's list in it.
function layout(w) {
  w.Element.prototype.getBoundingClientRect = function () {
    const side = this.classList.contains("cplpf-side") ? [...this.parentNode.children].indexOf(this) : -1;
    const at = side >= 0 ? [20 + side * 310, 80, 300, 70] : this.tagName === "SPAN" && /cplpf-askl/.test(this.parentNode && this.parentNode.className || "") ? [20, 40, 120, 20] : this.tagName === "INPUT" ? [20, 80, 600, 46]
      : this.tagName === "SELECT" ? [630, 80, 260, 46] : this.classList.contains("cplpf-point") ? [...read(this.style.transform), 36, 31] : [0, 0, 1000, 300];
    return { left: at[0], top: at[1], width: at[2], height: at[3], right: at[0] + at[2], bottom: at[1] + at[3], x: at[0], y: at[1] };
  };
}
const read = (t) => (/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(t || "") || []).slice(1).map(Number), where = (n) => read(n && n.style.transform);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let p = await V.open({ unasked: true });
  const flights = [], nodes = () => [...p.root.querySelectorAll(".cplpf-point")];
  const again = async () => { p.w.CPL_PATHWAYS_FRAME.point(); layout(p.w); p.w.Element.prototype.animate = function (k, o) { const f = { k, ms: o.duration, node: this, cut: 0, cancel() { f.cut++; } }; flights.push(f); return f; }; const F = p.w.CPL_PATHWAYS_FRAME, d = p.door(); F.point(d, d.querySelector("#cplpf-pick-says"), [...d.querySelectorAll(".cplpf-side")]); };
  check("⭐ (a) the page opens with the pointer by words that say the same", nodes().length === 1 && txt(p.door().querySelector("#cplpf-pick-says")) === "Choose your view" && p.shown(p.door().querySelector("#cplpf-pick-says")), nodes().length);
  check("(a) the words name the group of choices", p.door().querySelector(".cplpf-pick").getAttribute("aria-labelledby") === "cplpf-pick-says");
  await again();
  const way = flights[0].k.map((x) => read(x.transform)), step = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), passes = [752, 442, 132].map((x) => way.findIndex((w) => step(w, [x, 56]) < 1));
  check("⭐ (a) it passes each of the three choices on one way, last to first, then rests at the end of the words", passes.every((n, i) => n > 0 && (!i || n > passes[i - 1])) && step(way[way.length - 1], [152, 35]) < 1 && where(nodes()[0])[0] === 152, [passes, way.length, where(nodes()[0])]);
  const longest = Math.max(...way.slice(1).map((w, i) => step(w, way[i])));
  check("⭐ (d) it glides: no two moments of the flight, 1/25 second apart, are far from each other", longest < 24 && flights[0].k.every((x, i, k) => !i || (x.offset - k[i - 1].offset) * flights[0].ms <= 41), longest);
  check("⭐ (d) under five seconds of motion, once", flights.length === 1 && flights[0].ms < 5000, flights.map((f) => f.ms));
  const choices = [...p.door().querySelectorAll(".cplpf-side")];
  choices[2].dispatchEvent(new p.w.Event("pointerenter"));
  check("⭐ (b) a choice under the mouse draws it near, and the flight gives way", where(nodes()[0])[0] === 20 + 620 + 130 - 18 && flights[0].cut === 1, [where(nodes()[0]), flights[0].cut]);
  choices[2].dispatchEvent(new p.w.Event("pointerleave")); choices[0].dispatchEvent(new p.w.Event("pointerenter")); await wait(330);
  check("⭐ (b) from one choice to the next it goes straight", where(nodes()[0])[0] === 20 + 130 - 18, where(nodes()[0]));
  choices[0].dispatchEvent(new p.w.Event("pointerleave")); await wait(330);
  check("(b) and it goes back to the words", where(nodes()[0])[0] === 152, where(nodes()[0]));
  choices[1].dispatchEvent(new p.w.Event("focus"));
  check("⭐ (b) the keyboard draws it too", where(nodes()[0])[0] === 20 + 310 + 130 - 18, where(nodes()[0]));
  await p.side("Student");
  check("⭐ (c) the next step is the search bar, and one pointer stands on the page", nodes().length === 1 && where(nodes()[0])[0] === 152 && p.shown(p.root.querySelector(".cplpf-row")), [nodes().length, where(nodes()[0])]);
  check("⭐ (e) it is never read aloud, and never in the way of a press", nodes()[0].getAttribute("aria-hidden") === "true" && /\.cplpf-point \{[^}]*pointer-events:none/.test(SRC) && !nodes()[0].querySelector("a, button"));
  const box = p.root.querySelector(".cplpf-row input");
  box.value = "w"; box.dispatchEvent(new p.w.Event("input", { bubbles: true }));
  check("⭐ (c) a typed letter sends it away", !nodes().length);
  box.value = ""; box.dispatchEvent(new p.w.Event("input", { bubbles: true })); await p.side("College").catch(() => {});
  check("(c) and it does not come back for a step already taken", !nodes().length, nodes().length);
  p = await V.open({ unasked: true, still: true }); flights.length = 0; await again();
  check("⭐ (d) a reader who asked for less motion sees it stand still by the words", !flights.length && nodes().length === 1 && where(nodes()[0])[0] === 152, [flights.length, where(nodes()[0])]);
  check("(e) its color is the MAP pointer's own, outlined to be seen on blue and on white", /\.cplpf-point path \{ fill:var\(--map-crimson\); stroke:var\(--white\)/.test(SRC));
  /* (f) to (h): the college's own reader, on a page that has its layout before its own code runs. pen is the width of a letter. */
  let pen = 7;
  const stage = (w) => {
    layout(w); flights.length = 0; w.CanvasRenderingContext2D = function () {};
    w.HTMLCanvasElement.prototype.getContext = () => ({ measureText: (t) => ({ width: t.length * pen }) });
    w.Element.prototype.animate = function (k, o) { const f = { k, ms: o.duration, o, cancel() {} }; flights.push(f); return f; };
  };
  const visit = async (o) => { p = await V.open(Object.assign({ unasked: true, before: stage }, o)); };
  const list = () => p.door().querySelector("select"), says = () => list().options[list().selectedIndex].text, stands = () => [nodes().length].concat(nodes().length ? where(nodes()[0]) : []);
  const LIST = [630 + 14 + 5 + "Choose your college".length * 7 + 12, 88], is = (at) => String(stands()) === String(at ? [1].concat(at) : [0]), BOX = [152, 35];
  await visit(); const opened = flights.length; await p.side("College");
  const f = flights[flights.length - 1], road = f.k.map((x) => read(x.transform)), leap = Math.max(...road.slice(1).map((w, i) => step(w, road[i])));
  check("⭐ (f) as a college with no college yet, the pointer stands by the words Choose your college, inside the list", is(LIST) && says() === "Choose your college" && p.shown(list()), [stands(), LIST, says()]);
  check("⭐ (g) it glides there in one flight from where it stood, with no hop, and rests", opened === 1 && flights.length === 2 && step(road[0], BOX) < 1 && step(road[road.length - 1], LIST) < 1 && leap < 24 && f.ms < 5000 && !f.o.iterations, [flights.length, road[0], road[road.length - 1], leap, f.o]);
  check("(e) there too it is never read aloud", nodes()[0].getAttribute("aria-hidden") === "true" && !txt(nodes()[0]));
  await p.type(p.door().querySelector("input"), "welding"); await p.press("Search");
  check("⭐ (f) words typed do not send it away: the search still waits for the college", is(LIST) && txt(p.door().querySelector("#cplpf-ask-say")) === "Choose your college first." && p.at() === "#cpl-pathways", [stands(), p.at()]);
  await p.choose(list(), "Norco College");
  check("⭐ (f) a college picked sends it away at once", is(null), stands());
  await p.choose(list(), "");
  check("(f) the list emptied again does not bring it back", says() === "Choose your college" && is(null), [says(), stands()]);
  await p.choose(list(), "Norco College"); await p.press("Search"); const there = p.at(); await p.back();
  check("⭐ (f) and it does not come back in that visit, though the list asks again", /college\/Norco/.test(there) && says() === "Choose your college" && is(null), [there, says(), stands()]);
  await p.press("Student"); const after = stands(); await p.press("College");
  check("(f) nor when a side is pressed again, as a student or as a college", String(after) === "0" && is(null), [after, stands()]);
  await visit(); await p.side("College"); await p.press("12");
  check("⭐ (h) a list of every college does not wait for one: no pointer on that page", p.at() === "#cpl-pathways/programs" && is(null), [p.at(), stands()]);
  await p.press("CPL Pathways");
  check("(f) back with no college picked, it stands where it stood, with no second flight", is(LIST) && flights.length === 2, [stands(), flights.length]);
  await p.press("Field Ironworkers"); const program = p.at(); await p.back();
  check("(f) a program's page names a college of its own, which is no pick", /42158/.test(program) && is(LIST), [program, stands()]);
  await p.press("12"); await p.choose([...p.root.querySelectorAll("select")].filter(p.shown).find((x) => [...x.options].some((o) => o.value === "Norco College")), "Norco College"); await p.press("CPL Pathways");
  check("⭐ (f) a college picked on another page counts as picked", says() === "Choose your college" && is(null), [says(), stands()]);
  await visit(); await p.side("College"); const sides = [];
  for (const side of ["Student", "Partner", "College"]) { await p.press(side); sides.push([side].concat(stands(), says())); }
  check("⭐ (h) a student and a partner are not asked for a college, so it goes to their box: one pointer on the page each time", String(sides) === String([["Student", 1, ...BOX, "Every college"], ["Partner", 1, ...BOX, "Every college"], ["College", 1, ...LIST, "Choose your college"]]), sides);
  await visit(); await p.side("Student"); await p.choose(list(), "Norco College"); await p.press("College");
  check("(h) a college still in the list when College is pressed is not asked for", list().value === "Norco College" && is(null), [list().value, stands()]);
  await visit(); await p.side("Student"); await p.choose(list(), "Norco College"); await p.press("Search"); const student = p.at(); await p.back(); await p.press("College");
  check("⭐ (f) a college a student read about is no pick: turned to College, the same visitor meets it", /college\/Norco/.test(student) && is(LIST), [student, stands()]);
  await visit({ hash: "#cpl-pathways/mine" });
  check("⭐ (f) an address that opens the page as a college shows it too, and no choice of a view stood before it", is(LIST) && flights.length === 1 && step(read(flights[0].k[0].transform), LIST) < 120, [stands(), flights.length]);
  await visit({ hash: "#cpl-pathways/programs" }); const before = stands(); await p.press("CPL Pathways");
  check("(a) a visit that began on another page meets it on the front page", before[0] === 0 && is(BOX) && txt(p.door().querySelector("#cplpf-pick-says")) === "Choose your view", [before, stands()]);
  await visit({ still: true }); await p.side("College");
  check("⭐ (g) a reader who asked for less motion sees it stand by the list at once", is(LIST) && !flights.length, [stands(), flights.length]);
  pen = 30; await visit(); await p.side("College");
  check("(f) words longer than the list do not push it over the list's own arrow", is([630 + 260 - 82 + 12, 88]), stands());
  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS  " : "FAIL  ") + r[0] + (r[1] ? "" : "  — " + JSON.stringify(r[2]))));
  console.log(results.length - bad.length + "/" + results.length + " checks passed"); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
