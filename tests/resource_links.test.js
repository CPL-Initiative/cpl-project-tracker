// Resource Links and the window behind What is CPL? (resource_links.js; Sam, 2026-12-31: "add a 'What is CPL?' link at the
// top of most cobi views as standard...and make it a popup window that includes some common terms and abbreviations used",
// "just open the CPL Fact sheet in the popup with focus on that section"). THE FAILURE MODE THIS GUARDS: a window that opens
// on a section the Fact Sheet no longer has, a list that links a page the site does not publish, a term with no meaning, or
// a window that closes and leaves a keyboard nowhere. The colors a reader sees are measured in a browser (npm run a11y --
// cobi-what-is-cpl-device): jsdom resolves no var(), and a browser puts a ground of its own behind a frame whose light or
// dark differs from its page's.
//   node tests/resource_links.test.js
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const SRC = fs.readFileSync("resource_links.js", "utf8"), SHEET = fs.readFileSync("fact-sheet/index.html", "utf8");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const txt = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
function page(html) { const w = new JSDOM("<!doctype html><html><body>" + (html || "") + "</body></html>", { url: "https://page.test/", runScripts: "outside-only", pretendToBeVisual: true }).window; w.eval(SRC); return w; }
const press = (w, n) => n.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
const escape = (w, n) => n.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
const wait = () => new Promise((r) => setTimeout(r, 40));

(async () => {
  // ── (a) a header that already holds the public list ──
  let w = page('<nav><button data-cplh-links aria-controls="p">Resource Links</button><div id="p"><ul class="cplh-nav"><li><a href="#">MAP</a></li></ul></div></nav>');
  w.eval(SRC); await wait();
  const said = [...w.document.querySelectorAll("#p li")].map((li) => txt(li.firstElementChild));
  check("⭐ (a) What is CPL? and Common terms come first in a page's own list, once", said.join() === "What is CPL?,Common terms,MAP", said);
  // A word marked "all" (a Library piece, library/piece_header.js) takes every link from here, each described by the line beside it.
  w = page('<nav><button data-cplh-links="all" aria-controls="p">Resource Links</button><div id="p"><ul class="cplh-nav"><li><a href="#">An older copy</a></li></ul></div></nav>');
  w.eval(SRC); await wait();
  const whole = [...w.document.querySelectorAll("#p li")], shared = w.CPL_LINKS.LINKS;
  check("⭐ (a) a list marked for it is the shared one, whole and once", whole.map((li) => txt(li.firstElementChild)).join() === ["What is CPL?", "Common terms"].concat(shared.map((x) => x[1])).join(), whole.map(txt));
  check("(a) each of its links opens in its own tab and is described by its line, in the header's own gray", whole.slice(2).every((li, i) => { const a = li.firstElementChild, on = w.document.getElementById(a.getAttribute("aria-describedby")); return a.target === "_blank" && a.rel === "noopener" && on === li.lastElementChild && on.className === "cplh-desc" && txt(on) === shared[i][2]; }));
  check("⭐ (a) the two first words take the header's own link blue, as the links beside them", /"\.cplh-nav button\[data-cpllk\] \{ color:var\(--cplh-link, " \+ link \+ "\); \}"/.test(SRC));

  // ── (b) the list for a header that draws its own panel ──
  const L = w.CPL_LINKS, ul = w.document.createElement("ul"); ul.innerHTML = L.list("cfr-w");
  const allow = fs.readFileSync(".github/pages_allowlist.txt", "utf8").split("\n").map((l) => l.replace(/^publish\??\s+/, "").trim());
  const ours = L.LINKS.filter((x) => !/^https:/.test(x[0])).map((x) => x[0]);
  check("⭐ (b) every page of this site it names is on disk and published", ours.length === 4 && ours.every((u) => fs.existsSync(u + "index.html") && allow.some((a) => a && (u + "index.html").indexOf(a) === 0)), ours);
  check("(b) every item has a line beside it, and a link opens in its own tab", ul.children.length === L.LINKS.length + 2 && [...ul.children].every((li) => txt(li.querySelector("span"))) && [...ul.querySelectorAll("a")].every((a) => a.target === "_blank" && a.rel === "noopener"));
  check("(b) the file itself is published", allow.includes("resource_links.js"));
  // My College's fifteen resources left with its tab (January 1, 2027): each stands here or on the Fact Sheet.
  const had = ["https://map.rccd.edu/cpl_implementation_guide/", "https://map.rccd.edu/statewidecpl/", "https://map.rccd.edu/cpllandingpages/", "https://map.rccd.edu/counselors/",
    "https://cpldashboardcccco.azurewebsites.net/insights/dashboard", "https://map.rccd.edu/", "https://map.rccd.edu/library", "https://www.asccc.org/pathways-credit"]
    .concat(["2025/07/07292025-AB-123-Chaptered-Version", "2025/07/credit-for-prior-learning-workplan", "2025/07/vision-2030-report", "2025/06/Scaling-Credit-for-Prior-Learning-in-California",
      "2024/07/Expected-Economic-Benefits-of-CPL-in-California", "2025/07/2025-CA-Master-Plan-for-Career-Education"].map((f) => "https://map.rccd.edu/wp-content/uploads/" + f + ".pdf"),
    ["https://www.wiche.edu/wp-content/uploads/2020/10/PLA-Boost-Report-CAEL-WICHE-Revised-Dec-2020.pdf"]);
  const here2 = L.LINKS.map((x) => x[0]), gone = had.filter((u) => here2.indexOf(u) < 0 && SHEET.indexOf('href="' + u + '"') < 0);
  check("⭐ (b) every resource My College listed is in this list or on the Fact Sheet", had.length === 15 && !gone.length, gone);
  check("⭐ (b) the two guides a college's staff read most are in this list, and no link is in it twice", ["cpl_implementation_guide/", "counselors/"].every((u) => here2.includes("https://map.rccd.edu/" + u)) &&
    [0, 1].every((k) => new Set(L.LINKS.map((x) => x[k])).size === L.LINKS.length));

  // ── (c) the window ──
  press(w, w.document.querySelector('#p [data-cpllk="cpl"]'));
  const D = w.document.querySelector("dialog.cpllk"), f = D && D.querySelector("iframe");
  check("⭐ (c) What is CPL? opens the window on the Fact Sheet's own section, which the Fact Sheet has", D && D.open && txt(D.querySelector("h2")) === "What is CPL?" && /fact-sheet\/#what-is-cpl$/.test(f.getAttribute("src")) && /<section id="what-is-cpl"/.test(SHEET), f && f.getAttribute("src"));
  check("(c) the window's title takes the focus, and names it", w.document.activeElement === D.querySelector("#cpllk-h") && D.getAttribute("aria-labelledby") === "cpllk-h");
  // The Fact Sheet's real markup, as the frame would hold it.
  const s = new JSDOM(SHEET.replace(/<script[\s\S]*?<\/script>/g, "")).window.document;
  Object.defineProperty(f, "contentDocument", { configurable: true, value: s });
  f.dispatchEvent(new w.Event("load"));
  const sec = s.getElementById("what-is-cpl"), hidden = (n) => { for (; n && n.style; n = n.parentNode) if (n.style.display === "none") return true; return false; };
  check("⭐ (c) that section stands alone: no header, no other section, and its title once", !hidden(sec.querySelector("p")) && hidden(sec.querySelector("h2")) && hidden(s.querySelector("header.cplh")) && [...s.querySelectorAll("main > section")].every((x) => x === sec || hidden(x)));
  check("(c) a link in it opens in its own tab", [...sec.querySelectorAll("a[href]")].length > 0 && [...sec.querySelectorAll("a[href]")].every((a) => a.target === "_blank"));
  escape(s.defaultView, sec.querySelector("a[href]"));
  check("⭐ (c) Escape pressed inside that section closes the window, and the word that opened it has the focus", !D.hasAttribute("open") && w.document.activeElement === w.document.querySelector('#p [data-cpllk="cpl"]'), txt(w.document.activeElement).slice(0, 40));
  press(w, w.document.querySelector('#p [data-cpllk="cpl"]'));
  Object.defineProperty(f, "contentDocument", { configurable: true, get() { throw new Error("another site's copy"); } });
  f.dispatchEvent(new w.Event("load"));
  check("(c) where the page cannot be reached, the Fact Sheet stands whole and scrolls", f.style.height === "70vh", f.style.height);
  press(w, D.querySelector("[data-cpllk-close]"));
  check("(c) Close closes it", !D.open && !D.hasAttribute("open"));
  // On the Fact Sheet itself the window frames that same page, and not every browser loads a page into a frame of its own address.
  const framed = (url) => {
    const own = new JSDOM('<!doctype html><html><body><button data-cpllk="cpl">What is CPL?</button></body></html>', { url, runScripts: "outside-only", pretendToBeVisual: true }).window;
    Object.defineProperty(own.document, "currentScript", { value: { src: "https://page.test/resource_links.js" } }); own.eval(SRC); press(own, own.document.querySelector("[data-cpllk]"));
    return own.document.querySelector("dialog.cpllk iframe").src;
  };
  const [there, here] = [framed("https://page.test/library/"), framed("https://page.test/fact-sheet/#contents")];
  check("⭐ (c) on the Fact Sheet itself the frame's address is not the page's own, and still that page and section", there === "https://page.test/fact-sheet/#what-is-cpl" && here.split("#")[0] !== "https://page.test/fact-sheet/" && new URL(here).pathname === "/fact-sheet/" && new URL(here).hash === "#what-is-cpl", [there, here]);

  // ── (d) the terms ──
  press(w, w.document.querySelector('#p [data-cpllk="terms"]'));
  check("⭐ (d) Common terms opens the same window at the terms", w.document.querySelectorAll("dialog.cpllk").length === 1 && D.hasAttribute("open") && w.document.activeElement === D.querySelector("#cpllk-terms"));
  const T = L.TERMS, key = (t) => t[0].toLowerCase().replace(/[^a-z]/g, "");
  check("⭐ (d) every term has a meaning, and an abbreviation its full name", T.every((t) => /\.$/.test(t[2]) && t[2].length > 15 && (!/^[A-Z][A-Z-]+$/.test(t[0]) || t[1])), T.filter((t) => !/\.$/.test(t[2]) || (/^[A-Z][A-Z-]+$/.test(t[0]) && !t[1])));
  check("(d) in order, each once", T.every((t, i) => !i || key(T[i - 1]) < key(t)), T.map((t) => t[0]));
  check("(d) MAP is Mapping Articulated Pathways, and CPL is credit", /^Mapping Articulated Pathways$/.test(T.find((t) => t[0] === "MAP")[1]) && /^College credit/.test(T.find((t) => t[0] === "CPL")[2]));
  press(w, D);
  check("(d) a press outside the window closes it", !D.hasAttribute("open"));

  // ── (f) the way out: the focus comes back to a word the reader can see ──
  // The public header itself, from a page that has it: its list shuts as soon as the focus leaves it for the window.
  const CAT = fs.readFileSync("library/adopt/index.html", "utf8"), top = CAT.slice(CAT.indexOf('<header class="cplh'), CAT.indexOf("<!-- cpl-public-header:end -->"));
  let v = page(top.replace(/<script>[\s\S]*<\/script>/, "")); v.eval(top.match(/<script>([\s\S]*)<\/script>/)[1]); await wait();
  const word = v.document.querySelector("[data-cplh-links]"), shelf = v.document.getElementById(word.getAttribute("aria-controls")), ask = shelf.querySelector('[data-cpllk="cpl"]');
  let heard = 0; v.document.addEventListener("keydown", () => { heard++; });
  for (const [how, out] of [["Escape", (win) => escape(v, win.querySelector("#cpllk-h"))], ["Close", (win) => press(v, win.querySelector("[data-cpllk-close]"))], ["a press outside it", (win) => press(v, win)]]) {
    press(v, word); ask.focus(); press(v, ask);
    const win = v.document.querySelector("dialog.cpllk"), stood = win.hasAttribute("open"), shut = shelf.hidden;
    out(win);
    check("⭐ (f) " + how + " closes it, and the word that opens the list has the focus, the list having shut", stood && shut && !win.hasAttribute("open") && v.document.activeElement === word, [stood, shut, txt(v.document.activeElement).slice(0, 40)]);
  }
  check("⭐ (f) Escape closes the window alone: the page under it never hears the key", heard === 0, heard);
  // COBI on a phone: the list is opened by a word inside another list, and both shut when the window closes.
  v = page('<button aria-controls="all">Views</button><div id="all"><button aria-controls="some">Resource Links</button></div><div id="some"><ul class="cplh-nav"><li><button data-cpllk="cpl">What is CPL?</button></li></ul></div>');
  const [views, more, first] = v.document.querySelectorAll("button"), both = [v.document.getElementById("all"), v.document.getElementById("some")];
  press(v, first); both.forEach((n) => { n.hidden = true; }); escape(v, v.document.querySelector("#cpllk-h"));
  check("⭐ (f) a list opened from inside another gives the focus to the first word that still shows", v.document.activeElement === views, txt(v.document.activeElement).slice(0, 40));
  both[0].hidden = false; press(v, first); escape(v, v.document.querySelector("#cpllk-h"));
  check("(f) and to the nearer word while that one shows", v.document.activeElement === more, txt(v.document.activeElement).slice(0, 40));

  // ── (g) light or dark: the section takes the window's own, whatever the page says of itself ──
  const DARK = { color: "rgb(214, 214, 208)", backgroundColor: "rgb(30, 30, 28)" }, LIGHT = { color: "rgb(58, 58, 54)", backgroundColor: "rgb(255, 255, 255)" };   // COBI's, as a browser gives them
  let now = LIGHT;
  v = page('<ul class="cplh-nav"><li><button data-cpllk="cpl">What is CPL?</button></li></ul>');
  const real = v.getComputedStyle.bind(v); v.getComputedStyle = (n, x) => (n.className === "cpllk" ? now : real(n, x));
  press(v, v.document.querySelector("button"));
  const held = v.document.querySelector("dialog.cpllk iframe"), inside = new JSDOM(SHEET.replace(/<script[\s\S]*?<\/script>/g, "")).window.document;
  Object.defineProperty(held, "contentDocument", { configurable: true, value: inside });
  const says = () => inside.documentElement.getAttribute("data-theme"), again = () => { escape(v, v.document.querySelector("#cpllk-h")); press(v, v.document.querySelector("button")); return says(); };
  now = DARK; held.dispatchEvent(new v.Event("load"));
  check("⭐ (g) a dark device with no theme picked, which COBI leaves unsaid: the section is dark", !v.document.documentElement.hasAttribute("data-theme") && says() === "dark", says());
  now = LIGHT; const l = again(); now = DARK; const k = again();
  check("⭐ (g) a theme picked between two openings is the section's too", l === "light" && k === "dark", [l, k]);
  // The Fact Sheet's cards and its note are drawn from these two of its names: in dark they take the window's ground, navy on the Library's pages.
  const own = (t) => inside.documentElement.style.getPropertyValue(t), cards = () => [own("--surface"), !!own("--surface-subtle")].join();
  now = { color: "rgb(227, 234, 244)", backgroundColor: "rgb(18, 35, 61)" }; again(); const navy = cards(); now = LIGHT; again();
  check("(g) in dark its cards stand on the window's ground, and in light on its own", navy === "rgb(18, 35, 61),true" && cards() === ",false" && ["--surface", "--surface-subtle"].every((t) => new RegExp("background:\\s*var\\(" + t + "\\)").test(fs.readFileSync("fact-sheet/factsheet.css", "utf8"))), [navy, cards()]);

  // ── (h) each page that loads the file holds a name for every color the window asks for, in light and in dark ──
  const names = { ground: ["--surface-opaque", "--card", "--surface"], words: ["--text-body", "--ink"], titles: ["--text-strong", "--heading", "--ink"], links: ["--cobalt", "--link"], lines: ["--border", "--line"] };
  for (const f of ["library/adopt/index.html", "library/adopt/evidence/index.html", "library/index.html"]) {
    const html = fs.readFileSync(f, "utf8"), root = (sel) => (html.match(new RegExp("\\n" + sel + " \\{([\\s\\S]*?)\\n\\}")) || [])[1] || "", missing = [];
    for (const sel of [":root", ':root\\[data-theme="dark"\\]']) for (const k in names) if (!names[k].some((t) => new RegExp("(^|[\\s;])" + t + ":\\s*#").test(root(sel)))) missing.push(sel + " " + k);
    check("⭐ (h) " + f + " colors the window itself, never the browser", !missing.length, missing);
  }
  // The Fact Sheet keeps its colors in a stylesheet of its own, the dark ones for the screen alone.
  const palette = fs.readFileSync("fact-sheet/factsheet.css", "utf8"), blocks = { light: /\n:root \{([\s\S]*?)\n\}/, dark: /\n {2}:root\[data-theme="dark"\] \{([\s\S]*?)\n {2}\}/ };
  const lacks = Object.keys(blocks).flatMap((t) => { const has = (blocks[t].exec(palette) || ["", ""])[1]; return Object.keys(names).filter((k) => !names[k].some((n) => new RegExp("[\\s;]" + n + ":\\s*(#|rgba\\()").test(has))).map((k) => t + " " + k); });
  check("⭐ (h) fact-sheet/factsheet.css colors the window itself, never the browser", !lacks.length, lacks);
  // The funding page has one theme, light.
  const fund = (/\n:root\{([\s\S]*?)\n\}/.exec(fs.readFileSync("funding-model/index.html", "utf8")) || ["", ""])[1], bare = Object.keys(names).filter((k) => !names[k].some((n) => new RegExp("[\\s;]" + n + ":#").test(fund)));
  check("⭐ (h) funding-model/index.html colors the window itself, never the browser", !bare.length, bare);
  const chain = (v) => SRC.slice(SRC.indexOf(v + ' = "var(')).split('"')[1];
  check("⭐ (h) and the window asks for them in that order, the browser's color last", [["bg", "ground"], ["ink", "words"], ["strong", "titles"], ["link", "links"], ["edge", "lines"]].every(([v, k]) => { let at = -1; return names[k].every((t) => { const i = chain(v).indexOf("var(" + t + ","), ok = i > at; at = i; return ok; }) && /, [A-Z]\w+\)+$/.test(chain(v)); }), ["bg", "ink", "strong", "link", "edge"].map(chain));

  // ── (i) a page's word says what its list does: Resource Links exactly where the page loads this file (Sam, 2026-12-31). A
  // Library piece takes the name and the whole list at once from library/piece_header.js, which Sierra's script brings, whether its
  // markup says Links or, made from the newer header, Resource Links ──
  const under = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? under(dir + "/" + e.name) : e.name === "index.html" ? [dir + "/" + e.name] : []);
  const told = under("library").map((f) => { const h = fs.readFileSync(f, "utf8"), src = (h.match(/<script src="([^"]*resource_links\.js)" defer>/) || [])[1];
    return { f, word: ((h.match(/<button[^>]*data-cplh-links[^>]*>([^<]*)</) || [])[1] || "").trim(), src, root: !!src && path.join(path.dirname(f), src) === "resource_links.js", piece: /<script src="[^"]*sierra\/sidebar\.js"/.test(h) }; }).filter((x) => x.word || x.src);
  const wrong = told.filter((x) => x.src ? !x.root || x.word !== "Resource Links" : x.word !== "Links" && !(x.piece && x.word === "Resource Links"));
  check("⭐ (i) every library page's word is Resource Links where it loads this file, and Links where nothing gives it the list", told.length > 3 && !wrong.length, wrong);
  check("(i) the Catalog, its evidence page and the Library's front page load it", ["library/adopt/index.html", "library/adopt/evidence/index.html", "library/index.html"].every((f) => told.some((x) => x.f === f && x.root)));

  // ── (j) the funding page keeps its own links, so the two words this file adds to them have to look as they do ──
  { const sheet = fs.readFileSync("funding-model/index.html", "utf8"), bits = (sheet.match(/<style[\s\S]*?<\/style>/g) || []).concat((/<header class="cplh[\s\S]*?<\/header>/.exec(sheet) || [""])[0].replace(/<script[\s\S]*?<\/script>/g, ""));
    const v = page(bits.join("")); await wait(); const list = [...v.document.querySelectorAll("#cplh-panel li > :first-child")], look = (el) => { const c = v.getComputedStyle(el); return ["font-weight", "font-size", "color", "min-height", "display"].map((k) => c.getPropertyValue(k)).join(" ").replace(/^normal /, "400 "); }, looks = list.map(look);
    check("⭐ (j) on the funding page every word of the list is drawn alike, What is CPL? and Common terms with the rest", list.length === 7 && list.slice(0, 2).map(txt).join() === "What is CPL?,Common terms" && new Set(looks).size === 1 && /^400 /.test(looks[0]), list.map((el, i) => txt(el) + ": " + looks[i])); }

  // ── (e) the look ──
  const veil = (SRC.match(/\.cpllk::backdrop \{([^}]*)\}/) || [])[1] || "";
  check("⭐ (e) the veil darkens the page behind in both: the ink's color in light, the ground's in dark", /light-dark\(color-mix\(in srgb, CanvasText \d+%, transparent\), color-mix\(in srgb, Canvas \d+%, transparent\)\)/.test(veil), veil);
  check("⭐ (e) no color of its own: each is a name the page holds", !/#[0-9a-f]{3,8}\b(?![\w-])/i.test(SRC.replace(/"#[^"]*"|'#[^']*'|\/#[^/]*\//g, "")) && ["--surface-opaque", "--text-body", "--text-strong", "--cobalt", "--border"].every((t) => SRC.includes("var(" + t + ",") && new RegExp("[;{\\s]" + t + ":").test(fs.readFileSync("index.html", "utf8"))));

  const bad = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "ok   " : "FAIL ") + x[0] + (x[1] ? "" : "  " + JSON.stringify(x[2] === undefined ? "" : x[2]).slice(0, 400))));
  console.log((results.length - bad.length) + "/" + results.length + " passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
