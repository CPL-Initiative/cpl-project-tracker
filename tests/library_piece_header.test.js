// The header row of a Library piece page (Sam, 2026-12-12: "all team library materials should have a back to team
// library button and the cccco logo should be left aligned"). library/piece_header.js, loaded on a piece by
// sierra/sidebar.js.
//
// Guards: the team sees Back to Team Library, an underlined word (no glyph) to the Library tab's address; the public
// copy shows none and keeps its public header; the header row takes the page's content gutter, so the logo sits on
// the content's outer edge; a page with no gutter of its own is left as it was; and sidebar.js loads the script on a
// piece page only.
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
const URL_ = "https://cpl-initiative.github.io/cpl-project-tracker/library/the-new-exhibit-module-training-guide-mxhsklz6/";

// A page parsed here may still read "loading"; the script then waits for DOMContentLoaded, as in a browser.
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
async function open(html, team) {
  const dom = new JSDOM(html, { url: URL_, runScripts: "outside-only" });
  const w = dom.window;
  if (team) w.localStorage.setItem("cpl_team_pass", "phrase");
  Object.defineProperty(w.document, "currentScript", { value: { src: "https://cpl-initiative.github.io/cpl-project-tracker/library/piece_header.js" } });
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
  check("⭐ the header row takes the page's gutter, so the logo sits on the content's outer edge",
    d.querySelector(".cplh-in").classList.contains("cplh-flush") && /\.cplh-in\.cplh-flush\{max-width:none;padding-left:var\(--gutter-l\);padding-right:var\(--gutter-r\)\}/.test(css));
  check("the new CSS uses tokens, no raw hex", !/#[0-9a-fA-F]{3,6}\b/.test(css));
  w.eval(SRC); await settle();
  check("a second load adds nothing", d.querySelectorAll(".cplh-back").length === 1 && d.querySelectorAll("style[data-piece-header]").length === 1);
}
{
  const w = await open(PIECE, false), d = w.document;
  check("⭐ the public copy shows no Back to Team Library and keeps its public header", !d.querySelector(".cplh-back") && d.querySelector("[data-cplh-links]") &&
    d.querySelector("[data-cplh-theme='dark']"));
  check("the public copy's logo still takes the page's gutter", d.querySelector(".cplh-in").classList.contains("cplh-flush"));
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
  check("no word of the piece changed", d.querySelector("main") && d.body.textContent === new JSDOM(PIECE).window.document.body.textContent);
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
  check("⭐ the white words reach only a header this script dressed", hero.hasAttribute("data-piece-band") && !/\.cpl-band(?!\[data-piece-band\])/.test(css) && !/\.top\.cpl-band|\.hero\.cpl-band/.test(css), css.match(/[^{}]*cpl-band[^{}]*/g));
}
{
  const w = await open(PIECE.replace(/class="hero"/, 'class="opening"'), false);
  check("a piece with no header of its own gets no blue", !w.document.querySelector(".cpl-band") && !w.document.querySelector('link[href$="/public_band.css"]'));
  check("⭐ and its links rest with no line all the same", w.document.documentElement.hasAttribute("data-piece-links"));
}
{
  const w = await open(PIECE.replace(/class="hero"/, 'class="hero cpl-band"'), false);
  check("a page whose markup carries the class keeps its own rule for its links", !w.document.documentElement.hasAttribute("data-piece-links") && !w.document.querySelector("[data-piece-band]"));
}
// sidebar.js loads it on a piece page and nowhere else.
const rx = (BAR.match(/if \((\/\\\/library[^\n]*?\$\/)\.test\(location\.pathname\)/) || [])[1];
const RE = rx ? eval(rx) : null;
check("⭐ sidebar.js loads library/piece_header.js", /new URL\('\.\.\/library\/piece_header\.js', SIERRA_URL\)/.test(BAR) && !!RE);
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
