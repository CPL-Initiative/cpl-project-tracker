// scripts/a11y.js — the area a word is measured on, where its ground is drawn (a light, a picture) and can only be read off a photograph.
//
// Until 2026-12-27 that area was every line box under the element. It cried wolf once the public headers turned white on blue: My CPL Story's name read 1:1
// against the white row above its letters, a sentence 1:1 against the chip inside it, and two Credential Catalog labels 1.05:1 against the panel open over
// them. Guards, on the check's own function with a layout drawn by hand (jsdom has none):
//   (1) the letters are read, from the tallest to the lowest, never the line box;
//   (2) the element's own words are read, never a chip inside the sentence, nor the space beside it;
//   (3) a word an opaque panel covers is not on screen, and the next word of its kind is still measured;
//   (4) a word the panel covers in part is read up to the panel's edge;
//   (5) a word under a clear layer, or one that takes no pointer, is still measured;
//   (6) a label kept for screen readers alone puts no ink on screen (SkyView's search label read 2.91:1 on the header it is clipped from).
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const src = fs.readFileSync(path.join(__dirname, "..", "scripts", "a11y.js"), "utf8");
const from = src.indexOf("function CONTRAST() {"), to = src.indexOf("function EXEMPT_CHECK(");
let bad = 0, n = 0;
const check = (name, ok, seen) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok || seen === undefined ? "" : "  saw " + JSON.stringify(seen))); };
check("the check's contrast function is where this test reads it", from > 0 && to > from);

const dom = new JSDOM(`<!doctype html><style>*{opacity:1;color:rgb(255,255,255);font-size:16px;font-weight:400}</style>
<div id="band" style="background-image:url(light.png)">
<h2 id="name">Valencia</h2>
<p id="ask">Ask <a id="chip" style="background-color:rgb(255,255,255);color:rgb(0,47,109)">Sierra</a> about your credit</p>
<span class="lab" id="a1"><b class="lab-w">Credit status</b></span><span class="lab" id="a2"><b class="lab-w">Region</b></span>
<i id="half">How credit is given</i><i id="clear">Under a clear layer</i><i id="quiet" style="pointer-events:none">No pointer</i><label id="spoken" style="overflow:hidden">Search courses</label>
</div><aside id="panel" style="background-color:rgb(255,255,255)"></aside><div id="glass"></div>`, { runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const box = (left, top, width, height) => ({ left, top, width, height });
// Every word's line box; the band is 1000 wide, the panel stands over everything from x = 700, the glass over y 300 to 330.
const LINES = { name: [box(40, 10, 400, 232)], ask: { "Ask ": [box(40, 260, 30, 20)], " about your credit": [box(130, 260, 160, 20)] }, "Credit status": [box(760, 100, 90, 20)], Region: [box(500, 100, 60, 20)],
  half: [box(640, 140, 120, 20)], clear: [box(40, 300, 120, 20)], quiet: [box(720, 200, 80, 20)], spoken: [box(40, 340, 90, 20)] };
w.Element.prototype.getBoundingClientRect = function () { return this.id === "spoken" ? box(40, 340, 1, 1) : box(0, 0, 100, 20); };
const cut = [];
w.Range.prototype.getClientRects = function () { const t = this.startContainer, p = t.nodeType === 3 ? t.parentElement : t;
  if (p !== t) cut.push([t.data.slice(this.startOffset, this.endOffset), t.data]);
  if (p.id === "ask") return p !== t ? LINES.ask[t.data] : [LINES.ask["Ask "][0], box(72, 260, 50, 20), LINES.ask[" about your credit"][0]];
  return LINES[p.id] || LINES[p.textContent.trim()] || []; };
d.elementFromPoint = (x, y) => (x >= 700 ? d.getElementById("panel") : y >= 300 && y <= 330 ? d.getElementById("glass") : d.getElementById("band"));
w.HTMLCanvasElement.prototype.getContext = () => ({ measureText: (t) => (t === "Valencia" ? { fontBoundingBoxAscent: 190, actualBoundingBoxAscent: 141, fontBoundingBoxDescent: 42, actualBoundingBoxDescent: 3 }
  : { fontBoundingBoxAscent: 15, actualBoundingBoxAscent: 15, fontBoundingBoxDescent: 5, actualBoundingBoxDescent: 5 }) });
const out = JSON.parse(w.eval(src.slice(from, to) + "\nJSON.stringify(CONTRAST())"));
const read = (el) => out.unmeasurable.filter((u) => u.el.startsWith(el)), boxes = (el) => (read(el)[0] || {}).boxes;

check("(1) ⭐ the name is read from its tallest letter to its lowest", JSON.stringify(boxes("h2#name")) === "[[40,58,400,146]]", boxes("h2#name"));
check("(2) ⭐ a sentence is read on its own words, on either side of the chip", JSON.stringify(boxes("p#ask")) === "[[40,260,30,20],[130,260,160,20]]", boxes("p#ask"));
check("(2) the space beside the chip is left out", cut.some(([got]) => got === "about your credit") && cut.some(([got]) => got === "Ask"), cut);
check("(3) ⭐ a word an open panel covers is not on screen", out.notPainted.includes("b.lab-w") && !read("b.lab-w").some((u) => u.text === "Credit status"), out.notPainted);
check("(3) ⭐ the next word of its kind is still measured", read("b.lab-w").some((u) => u.text === "Region"), read("b.lab-w"));
const half = boxes("i#half") || [[0, 0, 0, 0]];
check("(4) ⭐ a word half covered is read up to the panel's edge, never across it", half.length === 1 && half[0][0] === 640 && half[0][0] + half[0][2] <= 700 && half[0][2] >= 48, half);
check("(5) a word under a clear layer is still measured", JSON.stringify(boxes("i#clear")) === "[[40,300,120,20]]", boxes("i#clear"));
check("(5) a word that takes no pointer is still measured", JSON.stringify(boxes("i#quiet")) === "[[720,200,80,20]]", boxes("i#quiet"));
check("(6) ⭐ a label kept for screen readers alone is not on screen", out.notPainted.includes("label#spoken") && !read("label#spoken").length, read("label#spoken"));
console.log(`${n - bad}/${n} checks passed`);
process.exit(bad ? 1 : 0);
