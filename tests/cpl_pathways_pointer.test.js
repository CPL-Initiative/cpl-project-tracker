// The MAP pointer shows the next step on CPL Pathways (cpl_pathways_frame.js, point; Sam, 2027-01-01: "should we have our
// little crimson map directional pointer friend playfully prompt for it? and anywhere else user needs to take a next step?").
//   (a) it opens beside Choose your view, after passing each of the three choices, and words say the same
//   (b) a choice under the mouse or the keyboard draws it near; it goes back to the words after, and not between two choices
//   (c) the next step is the search bar; a typed letter sends it away, and it does not come back
//   (d) one smooth sweep with no hop ("it hops pretty quickly...maybe smooth it out a bit"), under five seconds of motion, and
//       none for a reader who asked for less
//   (e) one at a time, never read aloud, never in the way of a press
// Run from repo root: `npm test` (or `node tests/cpl_pathways_pointer.test.js`).
const fs = require("fs"), V = require("./cpl_pathways_views_page.js"), txt = V.txt, results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const SRC = fs.readFileSync("cpl_pathways_frame.js", "utf8");
// A page with a layout: each choice 300px wide on one row, the words above them, the bar below.
function layout(w) {
  w.Element.prototype.getBoundingClientRect = function () {
    const side = this.classList.contains("cplpf-side") ? [...this.parentNode.children].indexOf(this) : -1;
    const at = side >= 0 ? [20 + side * 310, 80, 300, 70] : this.tagName === "SPAN" && /cplpf-askl/.test(this.parentNode && this.parentNode.className || "") ? [20, 40, 120, 20] : this.tagName === "INPUT" ? [20, 80, 600, 46] : [0, 0, 1000, 300];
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
  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS  " : "FAIL  ") + r[0] + (r[1] ? "" : "  — " + JSON.stringify(r[2]))));
  console.log(results.length - bad.length + " of " + results.length + " passed"); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log("FAIL  " + (e && e.stack || e)); process.exit(1); });
