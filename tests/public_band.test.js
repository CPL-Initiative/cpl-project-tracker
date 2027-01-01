// The public header standard (Sam, 2026-12-27): the College Collections header's blue, light and seal on every public view, the funding page first
// ("the same blue header with the downlight and seal ... I don't want anything else changed on the page"). What this guards:
//   (1) library/public_band.css is what scripts/build_public_band.js writes from the College Collections code, so the two never drift;
//   (2) the seal the file points to exists, and nothing in it paints on paper, where white words would vanish;
//   (3) a clickable word on the band is white and heavier with no underline at rest, and the keyboard can see where it is;
//       and where words cross the light on the band's floor, the shade over it follows the light's own shape;
//   (4) each public page on the standard links the file and puts cpl-band on its header.
//   (5) SkyView's header has one look by night and by day, and its controls are words: no border, fill or underline at rest, a gold line under what is on.
//   (6) the blue masthead with no logo (Sam, 2026-12-31): one ground with the band under it, the name and the controls in white words, one source for every page.
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0, bad = 0; const check = (name, ok, why) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  -> " + JSON.stringify(why))); };
const B = require("../scripts/build_public_band.js"), css = read("library/public_band.css");
check("(1) the shared band is the College Collections header's own ground", css === B.css(), "run node scripts/build_public_band.js");
// The numbers come from the College Collections code and the colors from the dashboard's tokens; a value that goes missing stops the build by name.
const K = require("../commons_canonical_lists.js"), CODE = read("commons_canonical_lists.js"), TOKENS = read("CPL_Dashboard.html"), says = (from) => { try { B.css(from); return "built"; } catch (e) { return e.message; } };
const without = (o, k) => { const c = Object.assign({}, o); delete c[k]; return c; };
["RAYS", "LIGHT", "lightOver", "SEAL", "sealed"].forEach((k) => check("(1) with no " + k + " the build stops and says so", says({ band: without(K, k) }).includes(" needs " + k + ","), says({ band: without(K, k) })));
check("(1) a missing part of the light or the seal is named too", says({ band: Object.assign({}, K, { LIGHT: without(K.LIGHT, "band") }) }).includes("LIGHT.band") && ["file", "wide", "phone"].every((k) => says({ band: Object.assign({}, K, { SEAL: without(K.SEAL, k) }) }).includes("SEAL." + k)));
["--seal-blue", "--on-seal-blue", "--lib-sig-mark"].forEach((t) => check("(1) with no " + t + " token the build stops and says so", says({ page: TOKENS.split(t + ":").join("--gone:") }).includes(" needs " + t + ","), says({ page: TOKENS.split(t + ":").join("--gone:") })));
["--cmn-beam", "--cmn-beam-deep"].forEach((t) => check("(1) with no " + t + " the build stops and says so", says({ code: CODE.split(t + ":").join("--gone:") }).includes(" needs " + t + ",")));
check("(1) the builder holds no color of its own", !/#[0-9a-f]{3,8}\b/i.test(read("scripts/build_public_band.js")));
const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
check("(2) the seal it draws is a file the site serves", urls.length === 3 && urls.every((u) => fs.existsSync(path.join(ROOT, "library", u)) && read(".github/pages_allowlist.txt").includes("commons_seal.svg")), urls);
check("(2) nothing paints on paper", css.replace(/\/\*[^]*?\*\//g, "").split(/(?=@media)/).filter((x) => x.trim()).every((x) => /^@media screen/.test(x.trim())));
check("(2) the words' color is set with the ground, never apart from it", /\.cpl-band\.cpl-band\{color:var\(--on-band\);background-color:var\(--band\);background-image:url/.test(css));
// A clickable word on the band (Sam, 2026-12-27: "take off the underlines on the links"): white, told by weight 600, the underline back on hover and focus.
const rule = (sel) => { const m = css.split("\n").find((l) => l.startsWith(sel + "{")); return m ? m.slice(sel.length) : ""; }, ON = ":root .cpl-band.cpl-band ", LINK = ON + ":is(a:not([class]),.sh-name)";
check("(3) a link on the band is white and weight 600", rule(ON + "a:not([class])") === "{color:var(--on-band);font-weight:600}", rule(ON + "a:not([class])"));
check("(3) a link and the student's name carry no underline at rest", rule(LINK) === "{text-decoration-line:none}", rule(LINK));
check("(3) the underline comes back under the pointer and the keyboard", rule(LINK + ":is(:hover,:focus-visible)") === "{text-decoration-line:underline}");
check("(3) the keyboard's ring is white on the blue", rule(ON + ":is(a,button,summary,input,select):focus-visible") === "{outline-color:var(--on-band)}");
// Words that cross the light on the band's floor (class cpl-band-words): the shade is centered where the light is, a little wider, and only where the light is at full strength.
const light = /radial-gradient\(ellipse ([\d.]+)% ([\d.]+)px at ([^,]+),/.exec(css), over = (css.match(/@media screen and \(min-width:1181px\)\{([^]*?)\}\}/) || [])[1] || "";
const dim = /::before\{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient\(ellipse ([\d.]+)% ([\d.]+)px at ([^,]+),color-mix\(in srgb,var\(--band\) 38%,transparent\) 55%,transparent\)/.exec(over);
check("(3) the shade under words that cross the light lies over that light", !!dim && dim[3] === light[3] && +dim[1] > +light[1] && +dim[2] > +light[2] && /isolation:isolate/.test(over), over);
check("(3) and a header that sets its own position keeps it", over.startsWith(":where(.cpl-band-words){position:relative}"), over.slice(0, 80));
check("(1) with no light on the floor the build stops and says so", says({ band: Object.assign({}, K, { sealed: () => "background-image:url(x)" }) }).includes("LIGHT.band.land"));
// Every public page on the standard: the stylesheet it links, and the header that carries the class in its markup (tag).
// A Library piece takes it from library/piece_header.js, which adds the link and the class together; the veteran map loads nothing, so the file is written into it, seal and all.
const SEAL64 = "url(data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, "commons_seal.svg")).toString("base64") + ")";
const INSIDE = css.replace(/url\(\.\.\/commons_seal\.svg\)/g, "var(--band-seal)").replace(".cpl-band{--band:", ":root{--band-seal:" + SEAL64 + ";--band:");
const PAGES = [
  { page: "funding-model/index.html", link: "../library/public_band.css", tag: /<section class="masthead[^>]*>/g },
  { page: "library/index.html", link: "./public_band.css", tag: /<section class="hero[^>]*>/g },
  { page: "library/adopt/index.html", link: "../public_band.css", tag: /<section class="hero[^>]*>/g },
  { page: "library/adopt/evidence/index.html", link: "../../public_band.css", tag: /<[a-z]+ class="[^"]*\bev-band\b[^>]*>/g },
  { page: "library/my-cpl-story/index.html", link: "../public_band.css", tag: /<main class="hero[^>]*>|<div class="cta[ "][^>]*>/g },
  { page: "library/cpl-innovation-showcase/index.html", link: "../public_band.css", tag: /<section class="top[^>]*>/g },
  { page: "library/cpl-opportunity/index.html", link: "../public_band.css", also: "college_cpl_workbook.js", tag: /<div class="cpo-hero\b(?!-)[^>]*>/g },
  { page: "library/piece_header.js", has: "new URL('./public_band.css', HERE)", tag: /head\.classList\.add\([^)]*\)/g },
  { page: "fact-sheet/index.html", link: "../library/public_band.css", tag: /<div class="masthead[^>]*>/g },
  { page: "kb-portal/index.html", link: "../library/public_band.css", tag: /<header class="brand[^>]*>/g },
  { page: "sierra/index.html", link: "../library/public_band.css", tag: /<div class="s-top[^>]*>/g },   // on her arriving view only: tests/sierra_blue_header.test.js
  { page: "veteran-sprint-map/ca_cpl_map_selfcontained.html", has: INSIDE, tag: /<header(?! class="cplh")[^>]*>/g },
  { page: "prototype/skyview.html", link: "../library/public_band.css", tag: /<header class="mast[^>]*>|<div class="u-top[^>]*>/g },
];
PAGES.forEach((p) => {
  check("(4) " + p.page + (p.link ? " links the shared band" : " brings the shared band in"), read(p.page).includes(p.has || '<link rel="stylesheet" href="' + p.link + '">'));
  const adds = (read(p.page) + (p.also ? read(p.also) : "")).match(p.tag) || [];
  check("(4) " + p.page + " puts it on its header, wherever the header is drawn", adds.length > 0 && adds.every((a) => /\bcpl-band\b/.test(a)), adds);
});
// Every piece in the Library has a header piece_header.js knows, and loads the script that brings it (sierra/sidebar.js). One is a sketch of CPL Pathways with no header of its own, and one the CPL Pathways tour,
// whose slides each draw a blue of their own.
const HEAD = /<(?:div|section|header)[^>]* class="hero[ "]|<header class="top"/, SKETCH = ["cpl-pathways-partners-ppm-cvc-assist", "cpl-pathways-tour"];
const pieces = fs.readdirSync(path.join(ROOT, "library")).filter((d) => fs.existsSync(path.join(ROOT, "library", d, "index.html")) && !PAGES.some((p) => p.page === "library/" + d + "/index.html"));
const outside = pieces.filter((d) => { const t = read("library/" + d + "/index.html"); return !/sierra\/sidebar\.js/.test(t) || !HEAD.test(t); });
check("(4) every Library piece takes it through piece_header.js", pieces.length > 10 && JSON.stringify(outside) === JSON.stringify(SKETCH), outside);
// Inside COBI the portal and the veteran map keep the header they had.
const PORTAL = read("kb-portal/styles.css"), WORD = (PORTAL.match(/\n\.btn \{([^}]*)\}/) || [])[1] || "", BACK = (PORTAL.match(/\n\.btn:hover, \.btn:focus-visible \{([^}]*)\}/) || [])[1] || "";
check("(3) the KB portal's words carry no underline at rest; it returns under the pointer and at keyboard focus", /text-decoration: none/.test(WORD) && /font-weight: 600/.test(WORD) && /text-decoration: underline/.test(BACK), [WORD, BACK]);
check("(4) framed in COBI, the portal's header drops it", /if \(window\.self !== window\.top\) document\.querySelector\("header\.brand"\)\.classList\.remove\("cpl-band"\)/.test(read("kb-portal/index.html")));
check("(4) framed in COBI, the veteran map's header drops it", read("veteran-sprint-map/ca_cpl_map_selfcontained.html").includes('if(document.documentElement.classList.contains("embed"))document.querySelector("main>header").className="";'));
// SkyView's menus, picks and folded controls stand on a light ground, so the header hands them the ink the band would have turned white.
const SKY = read("prototype/ccr_atlas_v1.html");
check("(4) on SkyView the title, the menu's dots and the window's icons turn white, and what stands on a light ground keeps its ink", /:root \.cpl-band\.cpl-band:is\(\.u-top,\.mast\)\{color:var\(--text-body\)\}/.test(SKY) &&
  /\.cpl-band:is\(\.u-top,\.mast\) :is\(\.u-title,\.brand,\.tag\),\.u-top\.cpl-band :is\(\.u-more,\.u-wins\)>\.u-ico:not\(:hover\)\{color:var\(--on-band\)\}/.test(SKY));
check("(4) and a menu that drops from its row, or a pick in the search, keeps the page's own keyboard ring", /:is\(\.u-more-panel,\.u-show-menu,\.u-views-menu,\.sug,\.askbox,\.u-tok\) :is\(a,button,summary,input,select\):focus-visible\{outline-color:var\(--focus-ring\)\}/.test(SKY));

// (5) SkyView's header, one look by night and by day (the team lead, 2026-12-28: r-this-week-in-the-colleges-and-skyview-header-sam-2026-12-28, and for the
// picture it follows r-skyview-header-one-look-night-and-day-sam-2026-12-28). Night once turned the row's boxes black on the blue. The page draws its own
// header here, from a map of one course, with two picks and an open list in it; what the sheets give each part is then read as a browser reads it: by weight,
// by order and by the window's width. A word's contrast needs a painted page, which `npm run a11y skyview` measures.
const { JSDOM } = require("jsdom"), nothing = () => {};
const POINT = { i: "WELD M1001", x: 0, y: 0, t: "Welding Practice", n: 1, s: 0, f: 0, r: 0, u: 3, c: 0, e: 1 };
const FILL = {
  __DATA__: JSON.stringify({ totals: { decision_components: 0, identities_inbrowser: 1, suggestion_groups: 0, member_rows: 1 }, detail: {},
    disciplines: [{ name: "Welding", decisions: 0, ids: 1, members: 1, flagged: 0, reviewed: 0 }] }),
  __UNIVDATA__: JSON.stringify({ counts: { identities: 1, stand_alone: 0, points: 1, orbiting: 0, orbiting_cross: 0, rim: 0, disciplines: 1 },
    why_bits: { subject: 1, subj4: 2, title: 4, top: 8, units: 16, credit: 32 }, bounds: { x0: -100, x1: 100, y0: -100, y1: 100 },
    islands: [{ d: "Welding", sh: "welding", x: 0, y: 0, r: 60, n: 1, sa: 0, al: 0, p: [POINT] }] }),
  __UNIVMEM__: JSON.stringify({ colleges: ["Alpha College"], counts: { identities: 1, members: 1, dropped_no_key: 0, cn_on_multiple_identities: 0 },
    m: { "WELD M1001": [[100000, "WELD 1", 0]] } }),
  __GRAPHJS__: "", __ESLDATA__: "null", __ESLJS__: "", __UNIVJS__: read("prototype/ccr_universe.js"),
  '<link rel="stylesheet" href="../library/public_band.css">': "<style>" + css + "</style>",
};
const brush = new Proxy({}, { set: (o, k, v) => { o[k] = v; return true; }, get: (o, k) => k in o ? o[k] : k === "measureText" ? (t) => ({ width: String(t).length * 6 }) :
  /^create/.test(String(k)) ? () => ({ addColorStop: nothing }) : nothing });
const sky = new JSDOM(Object.keys(FILL).reduce((page, k) => page.replace(k, () => FILL[k]), SKY), { runScripts: "dangerously", pretendToBeVisual: true,
  url: "https://example.org/prototype/skyview.html", beforeParse(w) {
    w.CPL_SKYVIEW_OPENS = "map"; w.HTMLCanvasElement.prototype.getContext = () => brush;
    w.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    w.ResizeObserver = function () { this.observe = this.unobserve = this.disconnect = nothing; };
    w.matchMedia = w.matchMedia || ((q) => ({ matches: false, media: q, addListener: nothing, removeListener: nothing, addEventListener: nothing, removeEventListener: nothing }));
  } });

// ── a small cascade ──
// A selector list, at its own commas.
const split = (list) => { const out = [""]; let deep = 0; for (const c of list) { deep += c === "(" ? 1 : c === ")" ? -1 : 0; if (c === "," && !deep) out.push(""); else out[out.length - 1] += c; } return out.map((x) => x.trim()); };
// Its weight: ids, then classes, then elements. :is(), :not() and :has() weigh as much as their heaviest part, :where() nothing.
const weight = (sel) => {
  let s = sel, sum = 0; const take = (re) => { let k = 0; s = s.replace(re, () => { k++; return " "; }); return k; };
  for (let m; (m = /:(is|not|has|where)\(/.exec(s));) {
    const start = m.index + m[0].length; let i = start; for (let deep = 1; deep; i++) deep += s[i] === "(" ? 1 : s[i] === ")" ? -1 : 0;
    if (m[1] !== "where") sum += Math.max(...split(s.slice(start, i - 1)).map(weight)); s = s.slice(0, m.index) + s.slice(i);
  }
  return sum + take(/::[\w-]+/g) + 1e6 * take(/#[\w-]+/g) + 1e3 * take(/\[[^\]]*\]|:[\w-]+(\([^)]*\))?|\.[\w-]+/g) + take(/[a-z][\w-]*/gi);
};
const fits = (media, px) => media.every((m) => m.split(",").some((one) => !/print|prefers|forced/.test(one) &&
  [...one.matchAll(/\((min|max)-width:\s*([\d.]+)(px|rem)\)/g)].map(([, end, at, unit]) => [end, at * (unit === "rem" ? 16 : 1)]).every(([end, at]) => end === "min" ? px >= at : px <= at)));
// Every rule that reaches a part of the page as it stands now, with the widths it asks for.
const reach = (d) => {
  const out = []; let turn = 0;
  const walk = (rules, media) => { for (const r of rules) if (r.selectorText) { turn++; split(r.selectorText.replace(/\s+/g, " ")).forEach((sel) => { const [, on, part = ""] = /^(.*?)(::[\w-]+)?$/.exec(sel), rank = weight(sel) * 1e4 + turn;
    d.querySelectorAll(on || "*").forEach((el) => out.push({ el, part, media, rank, style: r.style })); }); } else if (r.cssRules) walk(r.cssRules, r.media ? media.concat(r.media.mediaText) : media); };
  [...d.styleSheets].forEach((sheet) => walk(sheet.cssRules, [])); return out;
};
// What wins at one width: element -> part ("" or a pseudo-element) -> property -> { v, k }.
const given = (rules, px) => {
  const got = new Map();
  rules.filter((r) => fits(r.media, px)).forEach((r) => {
    if (!got.has(r.el)) got.set(r.el, {}); const parts = got.get(r.el), p = parts[r.part] = parts[r.part] || {};
    for (let i = 0; i < r.style.length; i++) { const name = r.style[i], k = r.rank + (r.style.getPropertyPriority(name) ? 1e12 : 0); if (!p[name] || p[name].k <= k) p[name] = { v: r.style.getPropertyValue(name), k }; }
  });
  return got;
};
const part = (got, el, which) => (got.get(el) || {})[which || ""] || {};
const from = (got, el, name) => { while (el && !part(got, el)[name]) el = el.parentElement; return el; };   // where an inherited value is set
const said = (got, el, v) => v.replace(/var\((--[\w-]+)(?:,((?:[^()]|\([^()]*\))*))?\)/g, (all, name, other) => {
  const at = from(got, el, name); return at ? said(got, at, part(got, at)[name].v) : other === undefined ? "unset" : said(got, el, other); });
const inherited = (got, el, name) => { const at = from(got, el, name); return at ? said(got, at, part(got, at)[name].v) : ""; };
// Everything the sheets say about a part of the page and all it holds, each var() read where it stands.
const look = (got, root) => { const out = new Map([["color-scheme", inherited(got, root, "color-scheme")]]);
  [root, ...root.querySelectorAll("*")].forEach((el, i) => Object.keys(got.get(el) || {}).forEach((which) => Object.entries(part(got, el, which)).forEach(([name, won]) => {
    if (!/^--|^color-scheme$/.test(name)) out.set(i + " " + (el.id || el.className || el.tagName) + which + " " + name, said(got, el, won.v)); })));
  return out; };
const unlike = (night, day) => [...new Set([...night.keys(), ...day.keys()])].filter((k) => night.get(k) !== day.get(k)).map((k) => k + ": by night " + night.get(k) + ", by day " + day.get(k));

(async () => {
  const w = sky.window, d = w.document, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  if (d.readyState !== "complete") await new Promise((r) => w.addEventListener("load", r)); await wait(20);
  const top = d.getElementById("u-top"), under = ["u-ro-line", "u-face-line"].map((id) => d.getElementById(id));
  ["welding", "WELD M1001"].forEach((x) => w.__ccrGoSuggestion(w.__ccrSuggest(x)[0]));
  const field = d.getElementById("gq"); field.value = "welding"; field.dispatchEvent(new w.Event("input", { bubbles: true })); await wait(400);
  const PARTS = [".u-bar .btn", ".u-tok", "#u-tok-clear", ".sug li", ".askbox", ".u-more-panel", ".u-show-menu"].filter((x) => !top.querySelector(x));
  check("(5) the header stands whole here: its row, two picks, the open list, its menus and the lines under it", PARTS.length === 0 && under.every(Boolean), PARTS);
  d.getElementById("u-night").click();
  check("(5) the page's own word Night puts the night on the page", d.body.classList.contains("u-dark"), d.body.className);
  // Only the page's night and day change between two readings, so a word that shows which of them is on reads alike in both.
  const by = (night) => { d.body.classList.toggle("u-dark", night); d.body.classList.toggle("u-day", !night); return reach(d); }, NIGHT = by(true), DAY = by(false);
  [1440, 1200, 1100, 390].forEach((px) => { const n = given(NIGHT, px), y = given(DAY, px), off = unlike(look(n, top), look(y, top)).concat(under.flatMap((x) => unlike(look(n, x), look(y, x)).slice(1)));
    check("⭐ (5) at " + px + "px every part of the header, its menus and its lines is drawn by night as by day", off.length === 0, off.length + " unlike: " + off.slice(0, 3).join(" | ")); });
  // The sign-in box opens over the map, and the other views carry the same header with the search in it, so night leaves both as they are too.
  d.getElementById("u-signin").hidden = false;
  [["the sign-in box", "#u-signin"], ["the other views' masthead and its search", ".mast"]].forEach(([what, at]) => { const el = d.querySelector(at);
    const off = el ? [1440, 390].flatMap((px) => unlike(look(given(NIGHT, px), el), look(given(DAY, px), el))) : ["not on the page"];
    check("\u2b50 (5) " + what + " is drawn by night as by day", off.length === 0, off.length + " unlike: " + off.slice(0, 3).join(" | ")); });
  const foot = d.getElementById("u-foot"), seen = unlike(look(given(NIGHT, 1440), foot), look(given(DAY, 1440), foot));
  check("(5) and the same reading sees the night at the foot of the map, where it belongs", seen.length > 5, seen.length);

  // The row's controls, by what they are: every button and menu word in it but those inside a menu, the picks' words, and the groups that hold them.
  const words = [...top.querySelectorAll(".u-bar :is(button,summary),.u-tok-act")].filter((el) => !el.closest(".u-show-menu")), toggles = words.filter((el) => el.hasAttribute("aria-pressed"));
  const groups = [...top.querySelectorAll(".u-bar>:is(.u-modes,.u-zgroup)")], sides = ["top", "right", "bottom", "left"];
  const last = (p, names) => names.reduce((won, name) => p[name] && (!won || p[name].k >= won.k) ? p[name] : won, null);
  const bare = (el, won, untold) => won ? /^(0|none|transparent)/.test(won.v) : untold || el.tagName !== "BUTTON";   // a button no rule reaches has the browser's own box
  const drawn = (got, el) => { const p = part(got, el); return [
    [sides.every((side) => bare(el, last(p, ["border", "border-width", "border-" + side, "border-" + side + "-width"]))), "a border"],
    [["color", "image"].every((x) => bare(el, last(p, ["background", "background-" + x]))), "a fill"],
    [bare(el, p["box-shadow"], true), "a shadow"], [bare(el, last(p, ["text-decoration", "text-decoration-line"]), true), "an underline"],
  ].filter((x) => !x[0]).map((x) => (el.id || el.className) + " has " + x[1]); };
  const WHITE = /--on-band:([^;}]+)/.exec(css)[1], GOLD = /--band-gold:([^;}]+)/.exec(css)[1];
  [true, false].forEach((on) => {
    toggles.forEach((el) => el.setAttribute("aria-pressed", on)); const rules = by(true), it = "a control that is " + (on ? "on" : "off");
    [1101, 1280, 1440].forEach((px) => {
      const got = given(rules, px), box = words.concat(groups).flatMap((el) => drawn(got, el)), ink = words.filter((el) => inherited(got, el, "color") !== WHITE).map((el) => el.id);
      const gold = toggles.filter((el) => { const line = part(got, el, "::after").background; return line && said(got, el, line.v) === GOLD; });
      check("⭐ (5) at " + px + "px " + it + " has no border, fill or underline at rest", words.length > 15 && groups.length > 5 && box.length === 0, box.slice(0, 6));
      check("(5) at " + px + "px " + it + " is a white word with " + (on ? "a gold" : "no") + " line under it", ink.length === 0 && toggles.length > 8 && gold.length === (on ? toggles.length : 0), [ink, gold.length, toggles.length]);
    });
  });
  // The shade over the band's light lies on the header without closing it off. Closed off, the header would open its menus under the map that follows it.
  const wide = given(DAY, 1440), lid = [part(wide, top).isolation, part(wide, top, "::before")["z-index"], part(wide, top)["z-index"]].map((x) => x ? x.v : "unset");
  check("(5) the shade over the light leaves the header open, so its menus drop over the map", top.classList.contains("cpl-band-words") && lid.join() === "auto,auto,unset", lid);
  // (6) The blue masthead. Sam, 2026-12-31, on a picture of the Credential Catalog: "mock looks good, but I prefer the blue masthead background we are using for
  // cobi front page rather than the white masthead with the CPL Initiative logo...just looks simpler and less distracting". A page takes it with two classes,
  // cpl-band-mast on its header and cpl-band-below on the band under it, and this reads every page that has either. A line at the join and a word's contrast
  // need a painted page: `npm run a11y public-adopt public-library public-adopt-evidence fact-sheet funding-model funding-model-simple` measures those.
  const RULED = ["library/index.html", "library/adopt/index.html", "library/adopt/evidence/index.html"], CO = "https://www.cccco.edu/about-us/chancellors-office/divisions/educational-services-and-support/credit-for-prior-learning/";
  const htmls = [...new Set(RULED.concat(PAGES.map((p) => p.page).filter((f) => /\.html$/.test(f)), pieces.map((x) => "library/" + x + "/index.html")))];
  const classed = (f) => /class="[^"]*\bcpl-band-(?:mast|below)\b/.test(read(f)), masted = htmls.filter(classed);
  const WEAR = RULED.concat("fact-sheet/index.html", "funding-model/index.html");   // the pages that bring it in their own markup; a Library piece takes it from piece_header.js
  check("(6) the Library's front page, the Catalog, its evidence page, the Fact Sheet and the funding page have the blue masthead", WEAR.every((f) => masted.includes(f)), WEAR.filter((f) => !masted.includes(f)));
  const LINKED = /<link rel="stylesheet" href="[^"]*public_band\.css">/, sheet = (text) => () => "<style>" + text + "</style>";
  // A page with the sheets it links from this site written in where it links them, so what its own say of the masthead is read with the shared one.
  const whole = (page, f) => page.replace(/<link rel="stylesheet" href="(\.[^"?#]+\.css)">/g, (all, href) => sheet(read(path.posix.join(path.posix.dirname(f), href)))());
  // library/piece_header.js adds two things to a page once it has loaded: cpl-band on a piece's own band, and for the team Back to Team Library, first at the right.
  const PIECE = read("library/piece_header.js"), [HEADS, ADDS, BACK_IS] = [/PIECE_HEAD = '([^']+)'/, /head\.classList\.add\(([^)]*)\)/, /a\.className = '([\w-]+)'/].map((re) => (re.exec(PIECE) || [])[1]);
  check("(6) piece_header.js still says where a piece's band is, what it adds there and how it names the team's link", !!HEADS && /'cpl-band'/.test(ADDS) && BACK_IS === "cplh-back" && /end\.insertBefore\(a, end\.firstChild\)/.test(PIECE), [HEADS, ADDS, BACK_IS]);
  masted.forEach((f) => {
    const page = read(f), at = new JSDOM(whole(page, f)).window.document, own = !at.querySelector(".cpl-band") && /sierra\/sidebar\.js/.test(page) && at.querySelector(HEADS); if (own) own.classList.add(...ADDS.match(/[\w-]+/g));
    const head = at.querySelector("header.cplh.cpl-band-mast"), band = at.querySelector(".cpl-band.cpl-band-below");
    check("⭐ (6) " + f + " has both, once each", !!head && !!band && at.querySelectorAll(".cpl-band-mast,.cpl-band-below").length === 2, [!!head, !!band]);
    const linked = LINKED.test(page.slice(0, page.indexOf("</head>"))); check("(6) " + f + " links the shared file in its head, so the masthead is blue from the first moment", linked, "no <link> to public_band.css there"); if (!head || !band || !linked) return;
    // The band is drawn over whatever stands before it, so nothing but the boxes it stands in may come between the two.
    const after = [...at.querySelectorAll("body *")].filter((el) => head.compareDocumentPosition(el) & 4 && !head.contains(el) && !el.closest("script,style,template,[hidden]")), between = after.slice(0, after.indexOf(band)).filter((el) => !el.contains(band));
    check("⭐ (6) " + f + ": the band is the first thing after the masthead", after.includes(band) && between.length === 0, between.slice(0, 3).map((el) => el.outerHTML.slice(0, 80)));
    const name = head.querySelector("a.cplh-name"), mine = [...head.querySelectorAll("a,button,summary,span,p,img,svg,picture")].filter((el) => !el.closest(".cplh-panel"));
    // Every word a reader can press, and the Fact Sheet's date, which stands among them. Light is the chosen theme here.
    const words = mine.filter((el) => /^(A|BUTTON|SUMMARY)$/.test(el.tagName) || el.closest("[role=status]") === el); words.forEach((el) => el.hasAttribute("aria-pressed") && el.setAttribute("aria-pressed", el.dataset.cplhTheme === "light"));
    const all = reach(at);
    // A picture may stand in the markup for paper alone (the Fact Sheet prints the logo).
    const pictures = mine.filter((el) => /^(img|svg|picture)$/i.test(el.tagName) && [1440, 390].some((px) => (part(given(all, px), el).display || {}).v !== "none"));
    check("⭐ (6) " + f + ": no logo, and the name in words opens the page the logo opened", pictures.length === 0 && mine[0] === name && name.textContent.trim() === "Credit for Prior Learning Initiative" && name.href === CO && name.target === "_blank" && name.rel === "noopener", mine.slice(0, 2).map((el) => el.outerHTML.slice(0, 120)));
    if (RULED.includes(f)) check("(6) " + f + ": then Resource Links, Theme, Light and Dark", mine.slice(1).map((el) => el.textContent.trim()).join(", ") === "Resource Links, Theme, Light, Dark", mine.map((el) => el.textContent.trim()));
    // A page may say how tall its masthead stands, in the file's own names for it (the Fact Sheet's has a line for its tools), and never how it looks.
    const draws = [], ask = (rules) => { for (const r of rules) if (r.selectorText) { if (/cpl-band-(?:mast|below)/.test(r.selectorText)) for (let i = 0; i < r.style.length; i++) if (!r.style[i].startsWith("--")) draws.push(r.selectorText + " " + r.style[i]); } else if (r.cssRules) ask(r.cssRules); };
    [...at.styleSheets].filter((x) => x.ownerNode.textContent !== css).forEach((x) => ask(x.cssRules));
    check("⭐ (6) " + f + " draws none of it itself: the look is the shared file's", draws.length === 0, draws);
    [1440, 1000, 390].forEach((px) => {
      const got = given(all, px), top = part(got, head), low = part(got, band), row = part(got, head.querySelector(".cplh-in")), v = (p, k) => p[k] ? said(got, p === low ? band : head, p[k].v).replace(/\s+/g, "") : "unset", tall = v(top, "--band-mast");
      check("⭐ (6) " + f + " at " + px + "px: the band reaches up by the masthead's own height and draws the one ground behind both", /^calc\(clamp\(/.test(tall) && v(low, "--band-mast") === tall && v(low, "margin-top") === "calc(-1*" + tall + ")" && v(low, "border-top") === tall + "solidtransparent" &&
        v(low, "background-origin") === "border-box" && v(row, "min-height") === tall && v(top, "position") === "static" && /^0(px)?$/.test(v(top, "border")) && v(top, "background") === inherited(got, band, "--band").replace(/\s+/g, ""), [tall, v(low, "--band-mast"), v(low, "margin-top"), v(low, "border-top"), v(low, "background-origin"), v(row, "min-height"), v(top, "position"), v(top, "border"), v(top, "background")]);
      const off = words.flatMap((el) => { const on = el.getAttribute("aria-pressed") === "true", p = part(got, el), line = last(p, ["text-decoration", "text-decoration-line"]), says = line ? said(got, el, line.v) : ""; return [
        inherited(got, el, "color") !== WHITE && "is not white", parseFloat((p["min-height"] || {}).v) < 25 && "is under 25px", !(parseFloat((p["min-height"] || {}).v) > 0) && "has no floor", on ? says !== "underline 2px " + GOLD && "has no gold line" : (line ? !/^none/.test(says) : el.tagName === "A") && "has a line at rest",
        ...drawn(got, el).filter((x) => !/underline/.test(x)).map((x) => x.replace(/^.* has /, "has ")) ].filter(Boolean).map((x) => el.textContent.trim() + " " + x); });
      check("⭐ (6) " + f + " at " + px + "px: every word is white, 25px or taller, with no border or fill, and only the chosen theme has a line", words.length >= 4 && off.length === 0, off);
    });
    // The team's link makes the row longer, so both boxes take two lines sooner, and three on a phone, where that link has a line of its own.
    const steps = () => { const got = given(reach(at), 1440); return [head, band].map((el) => ["--band-wide", "--band-slim"].map((k) => said(got, el, (part(got, el)[k] || { v: "unset" }).v)).join(" ")); }, alone = steps();
    const back = at.createElement("a"); back.className = BACK_IS; back.textContent = "Back to Team Library"; head.querySelector(".cplh-end").prepend(back); const team = steps(), white = inherited(given(reach(at), 1440), back, "color"); back.remove();
    check("⭐ (6) " + f + ": with the team's link in it, the words take two lines sooner and three on a phone", alone.every((x) => x === "43.75rem 0rem") && team.every((x) => x === "56.25rem 35rem") && white === WHITE, [alone, team, white]);
    // The masthead has no fill of its own over the band, so a skip link under its words would show through them.
    const level = (el) => +((part(given(all, 1440), el)["z-index"] || {}).v || 0), skip = at.querySelector('body a[href^="#"]');
    check("⭐ (6) " + f + ": the skip link stands over the masthead's words", !!skip && level(skip) > level(head.querySelector(".cplh-in")), skip && [level(skip), level(head.querySelector(".cplh-in"))]);
    // Beside Ask Sierra's bar the page is narrower than its window, so the lines follow the page.
    const width = (px) => { const got = given(reach(at), px); return [head, band].map((el) => said(got, el, part(got, el)["--band-page"].v)); }, shut = width(1280); at.documentElement.classList.add("sbar-open"); const open = width(1280), over = width(1100);
    check("(6) " + f + ": the lines follow the page's width, less Ask Sierra's bar where it stands beside", [shut, over].every((w) => w.every((x) => x === "100vw")) && open.every((x) => x === "calc(100vw - 420px)"), [shut, open, over]);
    // The list stands on the page's own ground: read with the shared file alone, and its hover and focus rules as if they were on.
    const plain = new JSDOM(page.replace(/<style[^>]*>[^]*?<\/style>/g, "").replace(LINKED, sheet(css.replace(/:is\(:hover,:focus-visible\)|:focus-visible/g, "")))).window.document; plain.querySelectorAll(".cplh button").forEach((el) => el.setAttribute("aria-expanded", "true"));
    const into = reach(plain).filter((r) => r.el.closest(".cplh")), hit = into.filter((r) => r.el.closest(".cplh-panel"));
    check("⭐ (6) " + f + ": no rule of the masthead reaches into the list that Resource Links opens", into.length > 20 && hit.length === 0, [into.length, hit.slice(0, 3).map((r) => r.el.outerHTML.slice(0, 80))]);
  });
  // The funding page's Simple view switch makes its masthead taller, and simple_view.js says how tall, to the header and the band alike. The page's own script draws it here.
  { const f = "funding-model/index.html", { window: v } = new JSDOM(whole(read(f), f), { runScripts: "outside-only" }), at = v.document, [head, band, spot] = ["header.cplh", ".cpl-band-below", "#svCenter"].map((q) => at.querySelector(q));
    v.CPL_FUNDING_TAB = { simplePackageShown: () => true, condCards: () => [], condFilter: () => "" }; v.eval(read("funding-model/simple_view.js"));
    const look = (px, bar) => { at.documentElement.classList.toggle("sbar-open", !!bar); const got = given(reach(at), px), tall = [head, band].map((el) => part(got, el)["--band-mast"].v.replace(/\s+/g, "")), own = part(got, spot);
      return { tall: tall[0], same: tall[0] === tall[1] && said(got, band, part(got, band)["margin-top"].v).replace(/\s+/g, "") === "calc(-1*" + said(got, band, tall[1]).replace(/\s+/g, "") + ")", line: (own.order || {}).v === "3" && (own["flex-basis"] || {}).v === "100%" }; };
    const wide = [1440, 1057].map((px) => look(px)), slim = [1056, 390].map((px) => look(px)).concat(look(1440, true));
    check("⭐ (6) with its Simple view switch the funding page's band still reaches up by the masthead's own height", !spot.hidden && [...wide, ...slim].every((x) => x.same), [wide, slim]);
    check("(6) the switch stands between the name and the links, and takes a line of its own at 66rem and under, or beside Ask Sierra's bar", wide.every((x) => !x.line && x.tall === "5.75rem") && slim.every((x) => x.line && x.tall === "calc(clamp(3rem,var(--band-two),4.75rem)+4.5rem)"), [wide, slim]);
    const sets = reach(at).filter((r) => r.el === band && r.style.getPropertyValue("--band-mast")), forced = sets.filter((r) => r.media.some((m) => m.includes("forced-colors")));
    check("(6) and in a contrast theme its band stays under the masthead, the switch there or not", forced.length === 2 && Math.max(...forced.map((r) => r.rank)) === Math.max(...sets.map((r) => r.rank)) && forced.every((r) => r.style.getPropertyValue("--band-mast") === "0px"), forced.map((r) => r.style.cssText)); }
  const acts = css.split("\n").filter((l) => l.startsWith(":root .cpl-band-mast.cpl-band-mast .cplh-in :is(a,button):not(.cplh-panel *)"));
  check("(6) the line comes back under the pointer and at keyboard focus, and the keyboard's ring is white and drawn whole", acts.some((l) => l.endsWith(":is(:hover,:focus-visible){text-decoration:underline}")) && acts.some((l) => l.endsWith(":focus-visible{outline:2px solid var(--on-band);outline-offset:2px}")), acts);
  // Read from the file's own text: jsdom drops a min-width that holds a clamp().
  check("(6) in two lines the words at the right reach from edge to edge, and in three the team's link has a line of its own", css.includes(" .cplh-end{min-width:clamp(0px,var(--band-two),100%);justify-content:space-between;") && css.includes(" .cplh-back{min-width:clamp(0px,var(--band-three),100%)}"));
  check("(6) Light and Dark are as wide as their words on every page, so the second line fits a window 320px wide", css.includes(" .cplh-theme button{min-width:26px}"));
  check("(6) in a contrast theme, which paints a clear border, the band stays under the masthead", /@media screen and \(forced-colors:active\)\{\.cpl-band-below\{--band-mast:0px\}\}\s*$/.test(css));
  check("(6) and the evidence page in the Catalog's frame, which hides its masthead, takes no room for it", /\.in-frame \.ev-band \{[^}]*--band-mast: 0px;/.test(read("library/adopt/evidence/index.html")));

  console.log(n - bad + "/" + n + " checks passed"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL (5) SkyView's header could not be read  -> " + (e && e.stack || e)); process.exit(1); });
