// The header row of a Library piece page: COBI's blue masthead with plain words in place of the logo (Sam, 2026-12-31: "I prefer
// the blue masthead background we are using for cobi front page rather than the white masthead with the CPL Initiative
// logo...just looks simpler and less distracting"; it replaces his 2026-10-21 ruling for the logo here), and Back to Team Library
// (Sam, 2026-12-12: "all team library materials should have a back to team library button"). library/piece_header.js, loaded on a
// piece by sierra/sidebar.js.
//
// Guards: every piece that carries the public header shows the words, linked where the logo was, and no picture; its list is
// Resource Links, filled by resource_links.js with What is CPL? and Common terms first, as COBI's own header has it; the
// piece's own header joins the masthead only where it touches it edge to edge; the team sees Back to Team Library, a word
// (no glyph) to the Library tab's address; the public copy shows none and keeps its public header; the header row takes the
// page's content gutter, so its words sit on the content's outer edge; a page with no gutter of its own is left as it was;
// and sidebar.js loads the script on a piece page only.
//
// Run from repo root: `npm test` (or `node tests/library_piece_header.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library/piece_header.js", "utf8");
const BAR = fs.readFileSync("sierra/sidebar.js", "utf8");
const PIECE = fs.readFileSync("library/the-new-exhibit-module-training-guide-mxhsklz6/index.html", "utf8")
  .replace(/<script\b[\s\S]*?<\/script>/gi, "");
const SITE = "https://cpl-initiative.github.io/cpl-project-tracker/", URL_ = SITE + "library/the-new-exhibit-module-training-guide-mxhsklz6/";

// A page parsed here may still read "loading"; the script then waits for DOMContentLoaded, as in a browser.
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
// `place` says where the page draws its two headers, since jsdom draws nothing: { header: [top, bottom, left, right], head: [the same] }, 0 to 1280 when it does not say.
async function open(html, team, place) {
  const dom = new JSDOM(html, { url: URL_, runScripts: "outside-only" });
  const w = dom.window;
  if (place) {
    const box = (sel, [top, bottom, left, right]) => { const e = w.document.querySelector(sel); if (e) e.getBoundingClientRect = () => ({ top, bottom, left: left || 0, right: right || 1280 }); };
    box("header.cplh", place.header); box(".hero, main > header.top", place.head);
  }
  if (team) w.localStorage.setItem("cpl_team_pass", "phrase");
  w.running = SITE + "library/piece_header.js";
  Object.defineProperty(w.document, "currentScript", { get: () => ({ src: w.running }) });
  w.eval(SRC);
  await settle();
  return w;
}

(async function () {

{
  const w = await open(PIECE, true), d = w.document;
  const back = d.querySelectorAll("header.cplh .cplh-back");
  check("⭐ the team sees one Back to Team Library in the header row", back.length === 1 && back[0].textContent === "Back to Team Library");
  check("⭐ it opens the Library tab's address", back[0] && back[0].href === "https://cpl-initiative.github.io/cpl-project-tracker/#library", back[0] && back[0].href);
  check("it leads the header row's end, before Links", back[0] && back[0].parentNode.classList.contains("cplh-end") && back[0].nextElementSibling &&
    back[0].nextElementSibling.classList.contains("cplh-links"));
  check("it is a plain word, no glyph or arrow", back[0] && /^[A-Za-z ]+$/.test(back[0].textContent));
  const css = (d.querySelector("style[data-piece-header]") || {}).textContent || "";
  check("it is a blue word with no line at rest, 25px tall, with a focus ring; the line returns under the pointer and at keyboard focus",
    /\.cplh-back\{[^}]*min-height:25px[^}]*color:var\(--cplh-link\);text-decoration:none/.test(css) && /\.cplh-back:is\(:hover,:focus-visible\)\{text-decoration-line:underline\}/.test(css) &&
    /\.cplh-back:focus-visible\{outline:2px solid var\(--cplh-link\)/.test(css), css.slice(0, 400));
  check("⭐ the header row takes the page's gutter, so its words sit on the content's outer edge",
    d.querySelector(".cplh-in").classList.contains("cplh-flush") && /\.cplh-in\.cplh-flush\{max-width:none;padding-left:var\(--gutter-l\);padding-right:var\(--gutter-r\)\}/.test(css));
  check("the new CSS uses tokens, no raw hex but a role's own value", !/#[0-9a-fA-F]{3,6}\b/.test(css.replace(/--[\w-]+:#[0-9a-fA-F]{6}(?=[;}])/g, "")));
  w.eval(SRC); await settle();
  check("a second load adds nothing", d.querySelectorAll(".cplh-back").length === 1 && d.querySelectorAll("style[data-piece-header]").length === 1);
}
{
  const w = await open(PIECE, false), d = w.document;
  check("⭐ the public copy shows no Back to Team Library and keeps its public header", !d.querySelector(".cplh-back") && d.querySelector("[data-cplh-links]") &&
    d.querySelector("[data-cplh-theme='dark']"));
  check("the public copy's words still take the page's gutter", d.querySelector(".cplh-in").classList.contains("cplh-flush"));
}
{
  const plain = PIECE.replace(/--gutter-l\s*:/g, "--x-l:");
  const w = await open(plain, true);
  check("a page with no gutter of its own keeps the header's centered column", !w.document.querySelector(".cplh-in").classList.contains("cplh-flush"));
}
{
  const w = await open("<!doctype html><html><head></head><body><main>No header</main></body></html>", true);
  check("a page with no public header is left alone", !w.document.querySelector(".cplh-back") && !w.document.querySelector("style[data-piece-header]"));
}
// The piece's own header stands on the public header's blue (Sam, 2026-12-27: "a new standard for all of our public views"): library/public_band.css and
// its class arrive together, so no word is ever white on white; a figure card and a field keep their own colors; paper keeps the light ground.
{
  const w = await open(PIECE, false), d = w.document, hero = d.querySelector(".hero"), links = () => d.querySelectorAll('link[href$="/library/public_band.css"]');
  check("⭐ a piece's header brings in library/public_band.css", links().length === 1 && links()[0].href === "https://cpl-initiative.github.io/cpl-project-tracker/library/public_band.css", links().length);
  check("⭐ the header stays as it was until the stylesheet is in", hero && !hero.classList.contains("cpl-band"));
  links()[0].dispatchEvent(new w.Event("load"));
  check("⭐ then it takes the blue, and the shade where its words cross the light", hero.classList.contains("cpl-band") && hero.classList.contains("cpl-band-words"), hero.className);
  const was = new JSDOM(PIECE).window.document, words = (doc, sel) => doc.querySelector(sel).textContent.replace(/\s+/g, " ").trim();
  check("no word of the piece changed", words(d, "main") && d.querySelector("main").textContent === was.querySelector("main").textContent);
  check("⭐ and its public header gained the words that stand for the logo and its list's full name, and no other", words(d, "header.cplh") === "Credit for Prior Learning Initiative " + words(was, "header.cplh").replace("Links ", "Resource Links "), words(d, "header.cplh").slice(0, 80));
  const css = d.querySelector("style[data-piece-header]").textContent, screen = css.slice(css.indexOf("@media screen"));
  check("the words on it are white, the short line gold, on screen only", /\.cpl-band\[data-piece-band\] :is\(h1,p,label,\.eyebrow,\.note\)\{color:var\(--on-band\)\}/.test(screen) && /:is\(\.title-accent,\.rule\)\{background:var\(--band-gold\)\}/.test(screen) &&
    !/cpl-band/.test(css.slice(0, css.indexOf("@media screen"))));
  w.CPL_PIECE_HEADER = false; w.eval(SRC); await settle();
  check("a header that already carries the class is left alone", links().length === 1);
  // Links (Sam, 2026-12-27: "take off the underlines on the links and just rely on the blue to indicate clickable"): on every piece, no line
  // at rest, the page's own line back under the pointer and at keyboard focus, and a chosen tab, sort, theme or open menu keeping its line as its mark.
  const rest = (screen.match(/:root\[data-piece-links\]:not\(#_\) :is\(a,button,summary\):not\([^{]*\{text-decoration-line:none\}/) || [""])[0];
  check("⭐ a clickable word on a piece carries no line at rest", d.documentElement.hasAttribute("data-piece-links") && !!rest, screen.slice(0, 300));
  check("the line returns under the pointer and at keyboard focus, and stays where it marks a state",
    [":hover", ":focus-visible", '[aria-pressed="true"]', '[aria-selected="true"]', "[aria-current]", '.cplh-word[aria-expanded="true"]', '[aria-sort="ascending"]', '[aria-sort="descending"]'].every((k) => rest.includes(k)), rest);
  check("a figure that was dark over a line is the page's link blue", /:is\(\.fact a,\.fig b a\)\{color:var\(--link,var\(--cobalt\)\)/.test(screen));
  check("the name of a column stays plain dark blue, with no link look (Sam, 2026-12-16)", !/\.sortbtn[^{}]*\{(?:[^{}]*;)?color:/.test(screen), screen.match(/[^{}]*sortbtn[^{}]*\{[^}]*\}/g));
  check("⭐ a link inside a sentence is a little bolder, in the room it took", /:is\(p,li,dd,figcaption,footer,li > span\) > a:not\(\.where a,nav a,\[data-piece-band\] a\)\{font-weight:600;letter-spacing:-\.01em\}/.test(screen));
  check("a line drawn as a word's bottom border is clear at rest and back under the pointer and at keyboard focus (the program map page)",
    /#barClose\)\{color:var\(--link,var\(--cobalt\)\);border-bottom-color:transparent\}/.test(screen) && /#barClose\):is\(:hover,:focus-visible\)\{border-bottom-color:currentcolor\}/.test(screen));
  // A piece's row of figures stands open, as on COBI's opening page: no box, border or shadow, and two even columns on a phone. Only a row a piece marks
  // as a list takes it: the adult education page draws its own figures, some of them buttons with a bar under the one in use.
  const fig = (screen.match(/\[role="list"\] > :is\(\.fact,\.fig\)\{([^}]*)\}/) || [])[1] || "";
  check("⭐ a piece's figures stand open", /padding:0;background:none;border:0;border-radius:0;box-shadow:none/.test(fig), fig);
  check("⭐ two even columns on a phone, and every rule keeps to a row marked as a list",
    /@media screen and \(max-width:560px\)\{:root\[data-piece-links\] \[role="list"\]:has\(> :is\(\.fact,\.fig\)\)\{gap:20px;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}\}/.test(screen) &&
    (screen.match(/[^{}]*\.(?:fact|fig)\b[^{}]*(?=\{)/g) || []).every((s) => /\[role="list"\]/.test(s) || /:is\(\.fact a,\.fig b a/.test(s)));
  check("the name under a number that is a link takes the line under the pointer", /\.fig:has\(a:is\(:hover,:focus-visible\)\) > span\{text-decoration:underline/.test(screen));
  check("paper keeps its lines", !/data-piece-links/.test(css.slice(0, css.indexOf("@media screen"))));
  // The Credential Catalog and My CPL Story carry the class in their own markup and color their own words: "Counted for the filters below." sits on a white
  // chip there, and read white on white while these rules reached every band.
  check("⭐ the white words reach only a header this script dressed", hero.hasAttribute("data-piece-band") && !/\.cpl-band(?!\[data-piece-band\]|-below\{)/.test(css) && !/\.top\.cpl-band|\.hero\.cpl-band/.test(css), css.match(/[^{}]*cpl-band[^{}]*/g));
}
{
  const w = await open(PIECE.replace(/class="hero"/, 'class="opening"'), false);
  w.document.querySelector('link[href$="/public_band.css"]').dispatchEvent(new w.Event("load"));
  check("a piece with no header of its own takes the blue masthead alone", !w.document.querySelector(".cpl-band,.cpl-band-below,[data-piece-band]") && w.document.querySelector("header.cplh").classList.contains("cpl-band-mast"));
  check("⭐ and its links rest with no line all the same", w.document.documentElement.hasAttribute("data-piece-links"));
}
{
  const w = await open(PIECE.replace(/class="hero"/, 'class="hero cpl-band"'), false);
  check("a page whose markup carries the class keeps its own rule for its links", !w.document.documentElement.hasAttribute("data-piece-links") && !w.document.querySelector("[data-piece-band]"));
}
// COBI's blue masthead (Sam, 2026-12-31), on every page under library/ that carries the public header. It is red when a logo comes back, when the words or their
// link are lost, when a piece stops loading the script that draws it, or when a new piece joins without it.
const NAME = "Credit for Prior Learning Initiative", CO = "https://www.cccco.edu/about-us/chancellors-office/divisions/educational-services-and-support/credit-for-prior-learning/";
const LIST = fs.readFileSync("resource_links.js", "utf8"), ROLES = [["--surface-opaque", "--card", "--surface"], ["--text-body", "--ink"], ["--text-strong", "--heading", "--ink"], ["--cobalt", "--link"], ["--border", "--line"]];
const TOUCHING = { header: [0, 60], head: [60, 500, 0, 1280] }, load = (w) => { const l = w.document.querySelector('link[rel="stylesheet"][href$="public_band.css"]'); if (l) l.dispatchEvent(new w.Event("load")); };
{
  const pieces = fs.readdirSync("library").filter((d) => fs.existsSync("library/" + d + "/index.html")).map((d) => [d, fs.readFileSync("library/" + d + "/index.html", "utf8")]).filter(([, h]) => /<header class="cplh[ "]/.test(h));
  check("the pieces that carry the public header are found", pieces.length >= 10, pieces.length);
  for (const [slug, html] of pieces) {
    // A page that loads resource_links.js from its own markup keeps that line here, as the reader's browser finds it.
    const w = await open(html.replace(/<script\b(?![^>]*resource_links\.js)[\s\S]*?<\/script>/gi, ""), false, TOUCHING), d = w.document, before = d.querySelectorAll("header.cplh .cplh-logo, header.cplh .cplh-name");
    // Until the stylesheet is in, the header stands as the piece's own markup has it: with the logo, or with the words where it was made from the newer header.
    const first = d.querySelector("header.cplh"), waits = first.className === (/<header class="(cplh(?: [^"]*)?)"/.exec(html) || [])[1] && !!first.querySelector(".cplh-logo") === html.includes('class="cplh-logo"'); load(w);
    const header = d.querySelector("header.cplh"), name = header.querySelector(".cplh-in > a");
    check(`⭐ ${slug}: COBI's blue masthead, with the words where the logo was`, header.classList.contains("cpl-band-mast") && !header.querySelector("img,svg,picture,.cplh-logo") && name && name.className === "cplh-name" && name.textContent === NAME && before.length === 1 && name === before[0],
      header.outerHTML.slice(0, 200));
    check(`⭐ ${slug}: the words open the Chancellor's Office CPL page, as the logo did`, name && name.href === CO && name.target === "_blank" && name.rel === "noopener", name && name.outerHTML.slice(0, 240));
    check(`${slug}: loads sierra/sidebar.js, which brings the masthead, and waits for its stylesheet`, waits && /<script src="\.\.\/\.\.\/sierra\/sidebar\.js" defer><\/script>/.test(html));
    // Resource Links, one name and one list (Sam, 2026-12-31: "maybe the best place for it would be under 'Resource Links' like we have on the public funding
    // page. ... don't you think we should include that on all cobi headers?"). The script it asks for is run from the address it was given, so a wrong one shows.
    const word = d.querySelector("[data-cplh-links]"), files = d.querySelectorAll('script[src*="resource_links"]'), own = /<script [^>]*resource_links\.js/.test(html), shelf = d.getElementById(word.getAttribute("aria-controls"));
    w.running = files[0] && new URL(files[0].getAttribute("src"), SITE + "library/" + slug + "/").href;
    check(`⭐ ${slug}: its list is Resource Links, and resource_links.js is asked for once`, word.textContent.trim() === "Resource Links" && files.length === 1 && w.running === SITE + "resource_links.js", [word.textContent.trim(), files.length, w.running]);
    w.eval(LIST); await settle();
    const items = [...shelf.querySelectorAll("li")], said = items.map((li) => li.firstElementChild.textContent.trim() + ": " + li.lastElementChild.textContent.trim()), L = w.CPL_LINKS.LINKS;
    check(`⭐ ${slug}: What is CPL? and Common terms come first in it, once`, items.filter((li) => li.querySelector("[data-cpllk]")).map((li) => items.indexOf(li) + li.firstElementChild.textContent).join() === "0What is CPL?,1Common terms", said.slice(0, 3));
    if (!own) check(`⭐ ${slug}: then the one list every header shares, each link with the line that says what it is`, said.slice(2).join() === L.map((x) => x[1] + ": " + x[2]).join() && items.slice(2).every((li, i) => { const a = li.firstElementChild, on = d.getElementById(a.getAttribute("aria-describedby"));
      return a.getAttribute("href") === (/^https:/.test(L[i][0]) ? "" : SITE) + L[i][0] && a.target === "_blank" && on === li.lastElementChild && on.className === "cplh-desc"; }), said);
    else check(`${slug}: then the page's own links, since its markup loads the file`, said.length >= 9 && said.slice(2).join() === [...new JSDOM(html).window.document.querySelectorAll(".cplh-nav li")].map((li) => li.firstElementChild.textContent.trim() + ": " + li.lastElementChild.textContent.trim()).join(), said);
    // The window takes the page's own colors, in light and in dark; a page with no name for one would leave it to the browser.
    const lacks = ["light", "dark"].flatMap((t) => { d.documentElement.setAttribute("data-theme", t); const c = w.getComputedStyle(d.documentElement); return ROLES.filter((r) => !r.some((k) => c.getPropertyValue(k).trim())).map((r) => t + " " + r[0]); });
    check(`${slug}: it holds a name for each color of the window that What is CPL? opens`, !lacks.length, lacks);
    items[0].firstElementChild.click(); const win = d.querySelector("dialog.cpllk");
    check(`⭐ ${slug}: What is CPL? opens the window on the Fact Sheet's own section`, win && win.hasAttribute("open") && win.querySelector("iframe").src === SITE + "fact-sheet/#what-is-cpl", win && win.querySelector("iframe").src);
  }
}
{
  // Until that file is in, and where it cannot load, the page's own links stand under the new name.
  const w = await open(PIECE, false); load(w); const was = new JSDOM(PIECE).window.document, list = (doc) => doc.querySelector(".cplh-nav").innerHTML;
  check("⭐ the page's own links stand until the shared list is in", w.document.querySelector("[data-cplh-links]").textContent === "Resource Links" && list(w.document) === list(was) && was.querySelectorAll(".cplh-nav a").length === 8);
  const plain = await open(PIECE.replace(/<nav class="cplh-links"[\s\S]*?<\/nav>/, ""), false); load(plain);
  check("a header with no list asks for none", plain.document.querySelector("header.cplh").classList.contains("cpl-band-mast") && !plain.document.querySelector('script[src*="resource_links"]'));
}
{
  const at = async (head, html, header) => { const w = await open(html || PIECE, false, { header: header || [0, 60], head }); load(w); const h = w.document.querySelector(".hero"); return [h.classList.contains("cpl-band"), h.classList.contains("cpl-band-below")].join(); };
  check("⭐ a header that touches the masthead edge to edge runs up under it, one blue", (await at([60, 500, 0, 1280])) === "true,true" && (await at([60.4, 500, 0, 1280])) === "true,true");
  check("⭐ and so it does in a page that opens beside Ask Sierra's bar, where both are narrower than the window", (await at([60, 500, 0, 860], "", [0, 60, 0, 860])) === "true,true");
  check("⭐ one that leaves room, is drawn as a card, or stands above it keeps its place", (await at([84, 463, 36, 1244])) === "true,false" && (await at([60, 463, 36, 1280])) === "true,false" && (await at([60, 463, 0, 1244])) === "true,false" && (await at([118, 283, 0, 1280])) === "true,false" && (await at([-440, 0, 0, 1280])) === "true,false");
  const mast = PIECE.replace('<header class="cplh"', '<header class="cplh cpl-band-mast"').replace(/<a class="cplh-logo"([^>]*)>[\s\S]*?<\/a>/, '<a class="cplh-name"$1>' + NAME + "</a>");
  check("a piece whose markup carries the masthead already has its own header joined to it all the same", mast !== PIECE && (await at([60, 500, 0, 1280], mast)) === "true,true");
  const w = await open(PIECE.replace("</head>", '<link rel="stylesheet" href="../public_band.css"></head>'), false, TOUCHING), l = () => w.document.querySelectorAll('link[href$="public_band.css"]');
  check("a page that asks for the stylesheet itself, as sidebar.js does for every piece, is not given a second one", l().length === 1); load(w);
  check("and is dressed when that one is in", w.document.querySelector("header.cplh").classList.contains("cpl-band-mast"));
  const css = w.document.querySelector("style[data-piece-header]").textContent;
  check("⭐ the Skip link opens over the masthead's words, which stand at 50", /:root :is\(\.skip,\.skip-link\):focus\{z-index:60\}/.test(css));
  check("the summit address's header, which starts below the page's own margin, runs up by that margin too", /main > header\.top\[data-piece-band\]\.cpl-band-below\{margin-top:calc\(-1\*var\(--pad\) - var\(--band-mast\)\)\}/.test(css));
}
// sidebar.js loads it on a piece page and nowhere else.
const rx = (BAR.match(/if \((\/\\\/library[^\n]*?\$\/)\.test\(location\.pathname\)/) || [])[1];
const RE = rx ? eval(rx) : null;
check("⭐ sidebar.js loads library/piece_header.js", /new URL\('\.\.\/library\/piece_header\.js', SIERRA_URL\)/.test(BAR) && !!RE);
check("⭐ and asks for the blue's stylesheet beside it, unless the page links it", /querySelector\('link\[rel="stylesheet"\]\[href\$="public_band\.css"\]'\)/.test(BAR) && /new URL\('\.\.\/library\/public_band\.css', SIERRA_URL\)/.test(BAR));
check("on a piece page", RE && RE.test("/cpl-project-tracker/library/the-new-exhibit-module-training-guide-mxhsklz6/") && RE.test("/cpl-project-tracker/library/adopt/index.html"));
check("never on the public Library, Sierra, the Fact Sheet or COBI", RE && !RE.test("/cpl-project-tracker/library/") && !RE.test("/cpl-project-tracker/sierra/") &&
  !RE.test("/cpl-project-tracker/fact-sheet/") && !RE.test("/cpl-project-tracker/") && !RE.test("/cpl-project-tracker/library/my-cpl-story/assets/x/"));

let pass = 0;
for (const [name, ok, why] of results) {
  console.log((ok ? "  ok  " : "  FAIL  ") + name + (ok || why == null ? "" : "  -- " + why));
  if (ok) pass++;
}
console.log("\nlibrary_piece_header.test.js: " + pass + "/" + results.length + " checks passed");
process.exit(pass === results.length ? 0 : 1);
})().catch(function (e) { console.error(e); process.exit(1); });
