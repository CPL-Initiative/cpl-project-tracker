// The public header standard (Sam, 2026-12-27): the College Collections header's blue, light and seal on every public view, the funding page first
// ("the same blue header with the downlight and seal ... I don't want anything else changed on the page"). What this guards:
//   (1) library/public_band.css is what scripts/build_public_band.js writes from the College Collections code, so the two never drift;
//   (2) the seal the file points to exists, and nothing in it paints on paper, where white words would vanish;
//   (3) a clickable word on the band is white and heavier with no underline at rest, and the keyboard can see where it is;
//       and where words cross the light on the band's floor, the shade over it follows the light's own shape;
//   (4) each public page on the standard links the file and puts cpl-band on its header.
//   (5) SkyView's header has one look by night and by day, and its controls are words: no border, fill or underline at rest, a gold line under what is on.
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
// Every public page on the standard: the stylesheet it links, and the header that carries the class, in its markup (tag) or in the script that draws it (header).
// A Library piece takes it from library/piece_header.js, which adds the link and the class together; the veteran map loads nothing, so the file is written into it, seal and all.
const SEAL64 = "url(data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, "commons_seal.svg")).toString("base64") + ")";
const INSIDE = css.replace(/url\(\.\.\/commons_seal\.svg\)/g, "var(--band-seal)").replace(".cpl-band{--band:", ":root{--band-seal:" + SEAL64 + ";--band:");
const PAGES = [
  { page: "funding-model/index.html", link: "../library/public_band.css", header: "funding-model/story_hero.js", adds: /classList\.add\("fh-hero"[^)]*\)/g },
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
  const adds = (read(p.header || p.page) + (p.also ? read(p.also) : "")).match(p.adds || p.tag) || [];
  check("(4) " + p.page + " puts it on its header, wherever the header is drawn", adds.length > 0 && adds.every((a) => /\bcpl-band\b/.test(a)), adds);
});
// Every piece in the Library has a header piece_header.js knows, and loads the script that brings it (sierra/sidebar.js). One is a sketch of CPL Pathways with no header of its own.
const HEAD = /<(?:div|section|header)[^>]* class="hero[ "]|<header class="top"/, SKETCH = ["cpl-pathways-partners-ppm-cvc-assist"];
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
const fits = (media, px) => media.every((m) => m.split(",").some((one) => !/print|prefers/.test(one) &&
  [...one.matchAll(/\((min|max)-width:\s*(\d+)px\)/g)].every(([, end, at]) => end === "min" ? px >= +at : px <= +at)));
// Every rule that reaches a part of the page as it stands now, with the widths it asks for.
const reach = (d) => {
  const out = []; let turn = 0;
  const walk = (rules, media) => { for (const r of rules) if (r.selectorText) { turn++; split(r.selectorText).forEach((sel) => { const [, on, part = ""] = /^(.*?)(::[\w-]+)?$/.exec(sel), rank = weight(sel) * 1e4 + turn;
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
  console.log(n - bad + "/" + n + " checks passed"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL (5) SkyView's header could not be read  -> " + (e && e.stack || e)); process.exit(1); });
