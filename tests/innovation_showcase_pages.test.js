// The Innovation Showcase pages (CCCCO Innovation Showcase, Dec 8, 2026), built by scripts/innovation_showcase/build.py:
// library/cpl-innovation-showcase/ (one laptop screen) and library/my-cpl-story/ (the My CPL Story slideshow).
// Guards: (1) both pages match a fresh build, so no figure is hand-typed into the HTML; (2) every Credit for Being You
// link and label uses creditforbeingyou.org (cfby.org does not resolve); (3) the slideshow's a11y contract from the
// approved mock: in <main>, one h1 always present, the closing slide inert and aria-hidden until it shows, a polite
// live region, Pause in the footer; (4) every story has a photo with name-and-college alt text and the page carries no
// internal field (src notes, full names); (5) every local asset a page names exists.
// Run from repo root: `node tests/innovation_showcase_pages.test.js`.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

let built = "";
try { built = execFileSync("python3", ["scripts/innovation_showcase/build.py", "--check"], { cwd: ROOT, encoding: "utf8" }); }
catch (e) { built = String(e.stdout || "") + String(e.stderr || e.message); }
check("(1) both pages match a fresh build", /both pages match/.test(built), built.trim());

// (7) The Library's publish job stamps an accessibility line before </body> (scripts/library_check.py). On
// 2026-12-08 that stamp turned main red: --check compared the stamped page with a fresh build byte for byte. The
// line is the Library's: the check reads past it, a rebuild carries it over, and any other change still fails.
let line = "";
try {
  line = execFileSync("python3", ["-c", [
    "import sys; sys.path.insert(0, 'scripts/innovation_showcase'); sys.path.insert(0, 'scripts')",
    "import build, library_check as lc",
    "fresh = '<main>x</main></body></html>\\n'",
    "block = lc.START + '\\n<div class=\"cpl-check-line\"><p>Accessibility: Not yet certified.</p></div>\\n' + lc.END",
    "stamped = '<main>x</main>\\n' + block + '\\n</body></html>\\n'",
    "print('past' if build.without_check_line(stamped) == fresh else 'not past')",
    "print('carried' if build.carry_check_line(stamped, fresh) == stamped else 'not carried')",
    "print('plain' if build.carry_check_line(fresh, fresh) == fresh else 'not plain')",
    "print('edit caught' if build.without_check_line(stamped.replace('x', 'y')) != fresh else 'edit missed')",
  ].join("\n")], { cwd: ROOT, encoding: "utf8" });
} catch (e) { line = String(e.stdout || "") + String(e.stderr || ""); }
check("(7) the check reads past the Library's accessibility line", /^past$/m.test(line), line.trim());
check("(7) a rebuild carries the committed line over", /^carried$/m.test(line), line.trim());
check("(7) a page with no line is written as built", /^plain$/m.test(line), line.trim());
check("(7) a change outside the line still fails the check", /^edit caught$/m.test(line), line.trim());

const pages = {
  show: path.join(ROOT, "library/cpl-innovation-showcase/index.html"),
  story: path.join(ROOT, "library/my-cpl-story/index.html"),
};
for (const [k, f] of Object.entries(pages)) {
  const html = fs.readFileSync(f, "utf8");
  const doc = new JSDOM(html).window.document;
  const links = [...doc.querySelectorAll("a")];
  check(`(2) ${k}: no cfby.org link or label`, !/cfby\.org/i.test(html.replace(/<!--[\s\S]*?-->/g, "")));
  check(`(2) ${k}: every Credit for Being You link is https://creditforbeingyou.org/`,
    links.filter((a) => /creditforbeingyou/i.test(a.href + a.textContent)).every((a) => a.href === "https://creditforbeingyou.org/"));
  check(`(2) ${k}: no "proposed" address left from the mock`, !/proposed/i.test(doc.body.textContent));
  check(`(1) ${k}: no unfilled placeholder`, !/\{\{\w+\}\}|__STORIES__|\/\*COMMON\*\//.test(html));
  check(`(1) ${k}: the seal as its icon`, !!doc.querySelector('link[rel="icon"][href="../../cccco_seal.png"]'));
  const dir = path.dirname(f);
  const refs = [...html.matchAll(/(?:src|href)="([^"#:?]+\.(?:png|jpg|woff2))"|url\(([^):?]+\.(?:png|jpg|woff2))\)/g)].map((m) => m[1] || m[2]);
  const missing = refs.filter((r) => !fs.existsSync(path.join(dir, r)));
  check(`(5) ${k}: every local asset it names exists`, refs.length > 0 && missing.length === 0, missing.join(", "));
}

{
  const sd = new JSDOM(fs.readFileSync(pages.show, "utf8")).window.document;
  const css = Array.from(sd.querySelectorAll("style"), (s) => s.textContent).join("\n"), box = (css.match(/\.kpi\{[^}]*\}/g) || []).pop() || "";
  check("(6) its small figures stand open: the last rule for them draws no box", /padding:0;border:0;border-radius:0;background:none/.test(box), box);
  check("(6) the showcase links to the My CPL Story page",
    [...sd.querySelectorAll("nav.links a")].some((a) => a.getAttribute("href") === "../my-cpl-story/" && /My CPL Story/.test(a.textContent)));
}

const html = fs.readFileSync(pages.story, "utf8");
const doc = new JSDOM(html).window.document;
const main = doc.querySelector("main");
check("(3) the slideshow is in <main>", main && main.contains(doc.getElementById("slides")));
check("(3) one h1, present when the closing slide shows", doc.querySelectorAll("h1").length === 1 &&
  doc.querySelector("h1").classList.contains("sr-only") && !doc.getElementById("cta").contains(doc.querySelector("h1")));
const cta = doc.getElementById("cta");
check("(3) the closing slide starts inert and aria-hidden", cta.hasAttribute("inert") && cta.getAttribute("aria-hidden") === "true");
const ctaPick = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/innovation_showcase/stories.json"), "utf8")).find((p) => p.cta);
const ctaImg = cta.querySelector(".ctaface img");
// The face comes from the story the CPL Story manager marks (cta in stories.json), never from the template (S808).
// The guard is on the template (its closing figure holds the placeholder and no story's photo), not on a name: on
// 2026-12-15 a save in the manager marked Valencia's story, and a check that the page never says "valencia" turned
// main red on a choice a person made (S816).
const TEMPLATE_FACE = (fs.readFileSync(path.join(ROOT, "scripts/innovation_showcase/stories_template.html"), "utf8")
  .match(/class="ctaface"[^>]*>([\s\S]*?)<\/figure>/) || [])[1];
const TEMPLATE_FACE_IS_A_PLACEHOLDER = typeof TEMPLATE_FACE === "string" && /__CTAFACE__/.test(TEMPLATE_FACE) && !/photos\/|<img/i.test(TEMPLATE_FACE);
check("(3) the closing slide: the marked story's photo, the headline, Ask Sierra and creditforbeingyou.org in a new tab",
  !!ctaPick && ctaImg.getAttribute("src") === "photos/" + ctaPick.k + ".jpg" &&
  fs.existsSync(path.join(ROOT, "library/my-cpl-story", ctaImg.getAttribute("src"))) &&
  ctaImg.getAttribute("alt") === ctaPick.name + ", " + ctaPick.college &&
  !/__CTAFACE__/.test(cta.outerHTML) && TEMPLATE_FACE_IS_A_PLACEHOLDER &&
  cta.querySelector("h2").textContent === "Your CPL story starts here" &&
  /\/sierra\/$/.test(cta.querySelector("a.askchip").href) &&
  cta.querySelector("a.cfby").getAttribute("target") === "_blank");
check("(3) the footer QR switches to the creditforbeingyou.org QR", !!doc.querySelector('footer img.qc[src="assets/qr-cfby.png"]'));
check("(3) a polite live region", doc.getElementById("live").getAttribute("aria-live") === "polite");
check("(3) Pause sits in the footer", !!doc.querySelector("footer button#pause"));
const S = JSON.parse(html.match(/var S=(\[.*?\]);\n/)[1]);
const src = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/innovation_showcase/stories.json"), "utf8"));
check("(4) every story in stories.json is on the page, in its order", S.length === src.length && S.every((p, i) => p.k === src[i].k));
// A new story can arrive before its photo does: its slide says Photo coming, and the hourly sync tries again (scripts/stories_sync.py).
const lost = S.filter((p) => p.photo ? !fs.existsSync(path.join(ROOT, "library/my-cpl-story", p.photo)) : fs.existsSync(path.join(ROOT, "library/my-cpl-story/photos", p.k + ".jpg")));
check("(4) every story shows the photo on file for it, and one with none on file says Photo coming", !lost.length && S.some((p) => p.photo)
  && (S.every((p) => p.photo) || /Photo coming/.test(fs.readFileSync(path.join(ROOT, "library/my-cpl-story/index.html"), "utf8"))), lost.map((p) => p.k).join(", "));
check("(4) the page carries no src note or full name", S.every((p) => !("src" in p) && !("fullName" in p)));
check("(4) photo alt text is name and college", /im\.alt=p\.name\+", "\+p\.college/.test(html));
// (8) Sam, Dec 8 (#4395): six photos sit higher in the frame; every other slide keeps the CSS default (50% 30%).
const POS = {ismael: "50% 55%", koa: "50% 55%", brandon: "50% 100%", haley: "50% 100%", marth: "50% 55%", david: "50% 70%"};
check("(8) the six repositioned photos carry their object-position and no other story carries one",
  S.every((p) => (POS[p.k] || undefined) === p.pos), S.filter((p) => (POS[p.k] || undefined) !== p.pos).map((p) => p.k).join(", "));
check("(8) the slide builder writes a story's pos to the photo's object-position",
  /if\(p\.pos\)im\.style\.objectPosition=p\.pos;/.test(html));
check("(8) the ellipse and the fade are unchanged", (html.match(/clip-path:ellipse\(67% 60% at 75% 50%\)/g) || []).length === 3);

let fail = 0;
for (const [name, ok, why] of results) { if (!ok) fail++; console.log((ok ? "PASS " : "FAIL ") + name + (ok || !why ? "" : "  -- " + why)); }
console.log(`\n${results.length - fail}/${results.length} passed`);
process.exit(fail ? 1 : 0);
