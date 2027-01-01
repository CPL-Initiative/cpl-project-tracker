// scripts/a11y.js — the area a word is measured on, where its ground is drawn (a light, a picture) and can only be read off a photograph.
//
// Until 2026-12-27 that area was every line box under the element. It cried wolf once the public headers turned white on blue: My CPL Story's name read 1:1
// against the white row above its letters, a sentence 1:1 against the chip inside it, and two Credential Catalog labels 1.05:1 against the panel open over
// them. Guards, on the check's own function with a layout drawn by hand (jsdom has none):
//   (1) the letters are read, from the tallest to the lowest, never the line box;
//   (2) the element's own words are read, never a chip inside the sentence, nor the space beside it;
//   (3) a word an opaque panel covers is not on screen, and the next word of its kind is still measured;
//   (4) a word the panel covers in part is read up to the panel's edge, in whole pixels: the part of a pixel beside the edge shows the panel's own border
//       (a caption on CPL Pathways read 1.94:1 on the border of Resource Links, 2027-01-01);
//   (5) a word under a clear layer, or one that takes no pointer, is still measured;
//   (6) a label kept for screen readers alone puts no ink on screen (SkyView's search label read 2.91:1 on the header it is clipped from).
// And from the review of #5609, where a real miss could still have hidden:
//   (7) what covers a word follows the browser's paint order: a panel's clear child over it, while the panel's own fill paints below, leaves it on screen,
//       as a veil at half strength does, and a framed page, which paints its own ground, covers it (Program Requirements, 2026-12-28);
//   (8) a word less than half on screen is read on what shows, and the next word of its kind is read too; one mostly on screen stands for its kind;
//   (9) the letters are read as they are drawn (capitals from text-transform, small capitals), in the word's own font even where its shorthand reads empty;
//   (10) the words left out as covered are named on every run, with no --verbose;
//   (11) a slide or a word still fading is read at the end of its fade, as the photograph shows it, never halfway;
//   (12) past the window's edge, where nothing is hit, a word is covered by a solid layer fixed over the whole window, and by nothing less (Program
//       Requirements' split view, 2026-12-28, over a line that COBI's new header moved just past the edge).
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
<i id="half">How credit is given</i><i id="past">Out from under a drawer</i><i id="low">On the fill</i><i id="veiled">Through a veil</i><i id="framed">Under a framed page</i>
<u class="kind">Kind mostly hidden</u><u class="kind">Kind in the light</u><s class="most">Kind mostly shown</s><s class="most">Kind standing by</s>
<em id="cap" style="text-transform:capitalize">aeon moon</em><em id="small">aeon noon</em><em id="fig">1,469</em>
<i id="coming">Under a slide coming in</i><i id="going">Under a slide going out</i><b id="rise" style="opacity:.2">Rising word</b><b id="fall" style="opacity:.7">Falling word</b><i id="under">Under a view that fills the window</i><i id="edge">On the window's last line</i><i id="foot">Over a bar at the foot</i><i id="along">Under a sheet that scrolls away</i><i id="clear">Under a clear layer</i><i id="quiet" style="pointer-events:none">No pointer</i><label id="spoken" style="overflow:hidden">Search courses</label>
</div><aside id="panel" style="background-color:rgb(255,255,255)"></aside><aside id="drawer" style="background-color:rgb(255,255,255)"></aside><div id="glass"></div><iframe id="frame" inert></iframe>
<div id="tray" style="background-color:rgb(255,255,255)"><span id="lid"></span></div><div id="veil" style="background-color:rgb(0,47,109);opacity:.5"></div>
<div id="cover" style="position:fixed;background-color:rgb(255,255,255)"></div><div id="bar" style="position:fixed;background-color:rgb(255,255,255)"></div><div id="sheet" style="background-color:rgb(255,255,255)"></div>
<div id="slide" style="background-color:rgb(0,47,109);opacity:.4"></div><div id="leaving" style="background-color:rgb(0,47,109);opacity:.6"></div>`, { runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window, d = w.document;
const box = (left, top, width, height) => ({ left, top, width, height });
// Every word's line box; the band is 1000 wide, the panel stands over everything from x = 700, the glass over y 300 to 330.
const LINES = { name: [box(40, 10, 400, 232)], ask: { "Ask ": [box(40, 260, 30, 20)], " about your credit": [box(130, 260, 160, 20)] }, "Credit status": [box(760, 100, 90, 20)], Region: [box(500, 100, 60, 20)],
  half: [box(640, 140, 120, 20)], past: [box(40.875, 800, 320, 20)], low: [box(40, 360, 100, 20)], veiled: [box(40, 400, 100, 20)], framed: [box(40, 900, 120, 20)], "Kind mostly hidden": [box(640, 440, 120, 20)], "Kind in the light": [box(40, 440, 120, 20)],
  "Kind mostly shown": [box(600, 480, 120, 20)], "Kind standing by": [box(40, 480, 120, 20)], cap: [box(40, 520, 80, 20)], small: [box(40, 560, 80, 20)], fig: [box(40, 600, 80, 20)],
  coming: [box(40, 640, 100, 20)], going: [box(40, 680, 100, 20)], rise: [box(40, 720, 100, 20)], fall: [box(40, 760, 100, 20)], clear: [box(40, 300, 120, 20)], quiet: [box(720, 200, 80, 20)], spoken: [box(40, 340, 90, 20)],
  under: [box(40, 1100, 100, 20)], edge: [box(40, 989.6, 100, 20)], foot: [box(240, 1100, 100, 20)], along: [box(440, 1100, 100, 20)] };
Object.defineProperty(w, "innerHeight", { value: 1000 });   // the window's edge: three words stand past it, and one with its middle in the last part of a pixel
const LAYERS = { cover: box(0, 0, 1024, 1000), bar: box(0, 940, 1024, 60), sheet: box(0, 0, 1024, 1000) };
w.Element.prototype.getBoundingClientRect = function () { return this.id === "spoken" ? box(40, 340, 1, 1) : LAYERS[this.id] || box(0, 0, 100, 20); };
const cut = [];
w.Range.prototype.getClientRects = function () { const t = this.startContainer, p = t.nodeType === 3 ? t.parentElement : t;
  if (p !== t) cut.push([t.data.slice(this.startOffset, this.endOffset), t.data]);
  if (p.id === "ask") return p !== t ? LINES.ask[t.data] : [LINES.ask["Ask "][0], box(72, 260, 50, 20), LINES.ask[" about your credit"][0]];
  return LINES[p.id] || LINES[p.textContent.trim()] || []; };
// What stands at a point, topmost first, as the browser lists it: what lies over the band, the word whose line is there, then what holds it.
const g = (id) => d.getElementById(id);
const wordAt = (x, y) => [...d.querySelectorAll("#band *")].find((e) => [].concat(...(e.id === "ask" ? Object.values(LINES.ask) : [LINES[e.id] || LINES[e.textContent.trim()] || []])).some((b) => x >= b.left && x <= b.left + b.width && y >= b.top && y <= b.top + b.height));
const hits = [];   // how many inert marks stand while a point is read
d.elementsFromPoint = (x, y) => { hits.push(d.querySelectorAll("[inert]").length); const word = wordAt(x, y), here = word ? [word, ...(word.parentElement.id === "band" ? [] : [word.parentElement])] : [], page = [g("band"), d.body, d.documentElement];
  if (y > 999) return [];   // as a browser answers past its edge, and in the last part of a pixel before it
  if (y === 999) return [g(x < 200 ? "cover" : x < 400 ? "bar" : "sheet"), ...page];
  if (x >= 700) return [g("panel"), ...(word && word.id === "quiet" ? [] : here), ...page];
  if (y >= 800 && y <= 820 && x < 262.6) return [g("drawer"), ...here, ...page];   // its edge, and its border, in the pixel that begins at 262
  if (y >= 300 && y <= 330) return [g("glass"), ...here, ...page];
  if (y >= 360 && y <= 380) return [g("lid"), ...here, g("band"), g("tray"), d.body, d.documentElement];   // the tray's fill paints below the word, its clear child above
  if (y >= 400 && y <= 420) return [g("veil"), ...here, ...page];
  if (y >= 900 && y <= 920) return [g("frame"), ...here, ...page];
  if (y >= 640 && y <= 660) return [g("slide"), ...here, ...page];
  if (y >= 680 && y <= 700) return [g("leaving"), ...here, ...page];
  return [...here, ...page]; };
// Four fades under way, each with the opacity it ends at, beside a color's fade that says nothing of opacity.
const fade = (id, end, prop = "opacity") => ({ transitionProperty: prop, effect: { target: g(id), pseudoElement: null, getKeyframes: () => [{ [prop]: "x" }, { [prop]: end }] } });
d.getAnimations = () => [fade("slide", "1"), fade("leaving", "0"), fade("rise", "1"), fade("fall", "0"), fade("name", "red", "color")];
// The pen, keeping what it was handed: a capital or a small capital stands taller than "aeon".
const pen = { font: "", fontVariantCaps: "", drew: [], measureText(t) { this.drew.push({ t, font: this.font, caps: this.fontVariantCaps });
  return t === "Valencia" ? { fontBoundingBoxAscent: 190, actualBoundingBoxAscent: 141, fontBoundingBoxDescent: 42, actualBoundingBoxDescent: 3 }
    : /^[aeonm ]+$/.test(t) ? { fontBoundingBoxAscent: 15, actualBoundingBoxAscent: this.fontVariantCaps === "small-caps" ? 10 : 9, fontBoundingBoxDescent: 5, actualBoundingBoxDescent: 0 }
    : /^[AEONMaeonm ]+$/.test(t) ? { fontBoundingBoxAscent: 15, actualBoundingBoxAscent: 12, fontBoundingBoxDescent: 5, actualBoundingBoxDescent: 0 }
    : { fontBoundingBoxAscent: 15, actualBoundingBoxAscent: 15, fontBoundingBoxDescent: 5, actualBoundingBoxDescent: 5 }; } };
w.HTMLCanvasElement.prototype.getContext = () => pen;
// jsdom has no font-variant-caps, and its font shorthand is never empty: the browser's reads empty beside tabular numerals.
const real = w.getComputedStyle.bind(w);
w.getComputedStyle = (e, q) => { const c = real(e, q), put = { small: { fontVariantCaps: "small-caps" }, fig: { font: "", fontStyle: "normal", fontWeight: "700", fontSize: "40px", fontFamily: "Georgia" } }[e.id];
  return put ? new Proxy(c, { get: (t, k) => (k in put ? put[k] : typeof t[k] === "function" ? t[k].bind(t) : t[k]) }) : c; };
const out = JSON.parse(w.eval(src.slice(from, to) + "\nJSON.stringify(CONTRAST())"));
const read = (el) => out.unmeasurable.filter((u) => u.el.startsWith(el)), boxes = (el) => (read(el)[0] || {}).boxes;

check("(1) ⭐ the name is read from its tallest letter to its lowest", JSON.stringify(boxes("h2#name")) === "[[40,58,400,146]]", boxes("h2#name"));
check("(2) ⭐ a sentence is read on its own words, on either side of the chip", JSON.stringify(boxes("p#ask")) === "[[40,260,30,20],[130,260,160,20]]", boxes("p#ask"));
check("(2) the space beside the chip is left out", cut.some(([got]) => got === "about your credit") && cut.some(([got]) => got === "Ask"), cut);
check("(3) ⭐ a word an open panel covers is not on screen", out.notPainted.includes("b.lab-w") && !read("b.lab-w").some((u) => u.text === "Credit status"), out.notPainted);
check("(3) ⭐ the next word of its kind is still measured", read("b.lab-w").some((u) => u.text === "Region"), read("b.lab-w"));
const half = boxes("i#half") || [[0, 0, 0, 0]];
check("(7) ⭐ a word under a framed page is not on screen, though the frame names no color", out.notPainted.includes("i#framed") && !out.unmeasurable.concat(out.results).some((u) => u.text === "Under a framed page"), out.notPainted);
check("(7) ⭐ an inert layer is hit while the words are read, and its mark goes back", hits.some((h) => h === 0) && !hits.some((h) => h > 0) && d.querySelectorAll("[inert]").length === 1, hits.slice(0, 4));
check("(4) ⭐ a word half covered is read up to the panel's edge, never across it", half.length === 1 && half[0][0] === 640 && half[0][0] + half[0][2] <= 700 && half[0][2] >= 48, half);
check("(4) ⭐ and from the first whole pixel past it, clear of the panel's border", JSON.stringify(boxes("i#past")) === "[[263,800,97.875,20]]", boxes("i#past"));
check("(5) a word under a clear layer is still measured", JSON.stringify(boxes("i#clear")) === "[[40,300,120,20]]", boxes("i#clear"));
check("(5) a word that takes no pointer is still measured", JSON.stringify(boxes("i#quiet")) === "[[720,200,80,20]]", boxes("i#quiet"));
check("(6) ⭐ a label kept for screen readers alone is not on screen", out.notPainted.includes("label#spoken") && !read("label#spoken").length, read("label#spoken"));
check("(7) ⭐ a word is on screen when only a panel's clear child lies over it", JSON.stringify(boxes("i#low")) === "[[40,360,100,20]]" && !out.notPainted.includes("i#low"), [boxes("i#low"), out.notPainted]);
check("(7) and when what lies over it is a veil it shows through", JSON.stringify(boxes("i#veiled")) === "[[40,400,100,20]]", boxes("i#veiled"));
const kinds = (el) => read(el).map((u) => u.text);
check("(8) ⭐ a word less than half on screen leaves its kind open: the next one is read too", JSON.stringify(kinds("u.kind")) === '["Kind mostly hidden","Kind in the light"]', kinds("u.kind"));
check("(8) one mostly on screen stands for its kind", JSON.stringify(kinds("s.most")) === '["Kind mostly shown"]', kinds("s.most"));
const drew = (t) => pen.drew.find((x) => x.t === t) || {};
check("(9) ⭐ a capitalized word is read from the top of its capitals", !!drew("Aeon Moon").t && !drew("aeon moon").t && JSON.stringify(boxes("em#cap")) === "[[40,522,80,14]]", [boxes("em#cap"), pen.drew.map((x) => x.t)]);
check("(9) small capitals are read as small capitals", drew("aeon noon").caps === "small-caps" && JSON.stringify(boxes("em#small")) === "[[40,564,80,12]]", [boxes("em#small"), drew("aeon noon")]);
check("(9) ⭐ a word whose font shorthand reads empty is read in its own font, and the setting does not stay on the pen", drew("1,469").font === "normal 700 40px Georgia" && drew("1,469").caps === "normal", drew("1,469"));
check("(10) ⭐ a covered word is handed back by name; one kept for screen readers alone is not", JSON.stringify(out.covered.filter((c) => !["i#coming", "i#framed", "i#under", "i#edge"].includes(c.el))) === '[{"el":"b.lab-w","text":"Credit status"}]', out.covered);
const line = w.eval(src.slice(from, to) + "\ncoveredLine('home', " + JSON.stringify([{ el: "b.lab-w", text: "Credit status" }, { el: "h1", text: "Fact Sheet" }, { el: "b.lab-w", text: "Region" }]) + ")");
check("(10) the run's line names the view, each kind, its words and how many", line === '   home: contrast  not on screen (covered), so not measured: b.lab-w x2 "Credit status" | h1 "Fact Sheet"', line);
check("(10) ⭐ and it is printed on every run, not only with --verbose", /\n\s*if \(c\.covered\.length\) console\.log\(coveredLine\(route\.name, c\.covered\)\);/.test(src));
check("(11) ⭐ a word under a slide still fading in is covered: the photograph shows the slide", out.covered.some((c) => c.el === "i#coming") && !read("i#coming").length, [out.covered, read("i#coming")]);
check("(11) and one under a slide on its way out is on screen", JSON.stringify(boxes("i#going")) === "[[40,680,100,20]]", boxes("i#going"));
check("(11) ⭐ a word fading in is scored at full strength, one fading out is left out", (read("b#rise")[0] || { fg: {} }).fg.a === 1 && !read("b#fall").length, [read("b#rise"), read("b#fall")]);
check("(12) ⭐ past the window's edge a word is covered by a solid layer fixed over the whole window, and so is one on its last line", ["i#under", "i#edge"].every((k) => out.covered.some((c) => c.el === k) && !read(k).length), [out.covered, read("i#under"), read("i#edge")]);
check("(12) ⭐ and by nothing less: a bar at the foot and a sheet that scrolls away leave it measured", JSON.stringify([boxes("i#foot"), boxes("i#along")]) === "[[[240,1100,100,20]],[[440,1100,100,20]]]", [boxes("i#foot"), boxes("i#along")]);
console.log(`${n - bad}/${n} checks passed`);
process.exit(bad ? 1 : 0);
