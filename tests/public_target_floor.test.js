// The public pages' controls clear the 24px target floor with a pixel to spare (S641, 2026-11-12).
//
// The CPL Library's accessibility check (library.js, checkDoc) found 8 links or buttons under
// 24 by 24px on DSP Credit Starting Points Version 3 ("Links" 43 by 23.9px), and Sam asked for the
// fix from the card (cpl_library request of 2026-11-11T15:30Z). Every one was sized at exactly
// min-height:24px: the public header's Links, Light and Dark, and the five Request Adopt links in
// the agency visual's tables. At a browser zoom of 90% or 133% (or a display scaled to match), layout
// rounds a 24px box down to the device pixel, so it measures 23.98 and both that check and WCAG 2.2's
// 24 by 24 count it short. Measured in Chromium with --force-device-scale-factor: 8 under at 0.9 and
// 1.333, 0 at 1, 0 once the floor is 25px. jsdom has no layout, so this guards the cause instead: no
// control rule in the shared sources the public pieces are built from may set a floor under 25px.
//
// The sources live in the vault (CPLBrain/04-projects/cpl-initiative): the public header that every
// public piece carries, the agency visual's builder, and ELL IET's tab script, which DSP imports.
// Found through CPL_VAULT_ROOT or ../CPLBrain, as scripts/check_generated.sh finds it; with no vault
// beside the tracker those checks print NOT RUN (CI has no vault), and a session holding it runs them.
// The tracker's own built pages (library/*/index.html and library/index.html) are checked always, in CI too.
// Run from repo root: `CPL_VAULT_ROOT=/path/to/CPLBrain node tests/public_target_floor.test.js`.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const vault = [process.env.CPL_VAULT_ROOT, path.join(ROOT, "..", "CPLBrain"), path.join(ROOT, "..", "COG-second-brain")]
  .filter(Boolean).find((v) => fs.existsSync(path.join(v, "04-projects", "cpl-initiative", "public-header", "header.html")));

// A rule is a control rule when its selector ends at a link, a button or a tab.
const CONTROL = /(^|[\s,>+~])(a|button)(\[[^\]]*\]|:[\w-]+(\([^)]*\))?)*\s*$|\[role="tab"\]|\.cplh-word|\.cplh-(logo|name)$|^\.word$/;
function floors(css) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sels = m[1].trim().split(",").map((s) => s.trim()).filter(Boolean);
    if (!sels.some((s) => CONTROL.test(s))) continue;
    const body = m[2];
    for (const prop of ["min-height", "min-width"]) {
      const v = body.match(new RegExp("(?:^|;)\\s*" + prop + "\\s*:\\s*([\\d.]+)px"));
      if (v) out.push({ sel: m[1].trim().replace(/\s+/g, " ").slice(-60), prop, px: +v[1] });
    }
  }
  return out;
}

const SOURCES = [
  ["public-header/header.html", "the public header (its name, the word that opens its list, the links there, Light and Dark)"],
  ["agency-visual/build.py", "the agency visual's tables (Request Adopt and every table link)"],
  ["ell-iet/make_tabs.py", "the tab script DSP imports (the tabs, band lists, contacts and glance links)"],
];

if (!vault) {
  console.log("NOT RUN  public_target_floor: the vault is not beside the tracker (attach CPLBrain, or set CPL_VAULT_ROOT)");
} else {
  const base = path.join(vault, "04-projects", "cpl-initiative");
  for (const [rel, what] of SOURCES) {
    const css = fs.readFileSync(path.join(base, rel), "utf8");
    const f = floors(css);
    const short = f.filter((x) => x.px < 25);
    check(`${rel}: ⭐ ${what} set their target floor at 25px or more, never exactly 24`,
      f.length > 0 && short.length === 0,
      f.length ? short.map((x) => `${x.sel} ${x.prop}:${x.px}px`).join(" · ") : "no control floor found: the selector match broke");
  }
  // The DSP piece built from them carries the same floors (the source a Library record's rebuild_from names).
  const built = path.join(base, "dsp-training", "20261020_DSP_Credit_Starting_Points_3.html");
  if (fs.existsSync(built)) {
    const f = floors(fs.readFileSync(built, "utf8"));
    const short = f.filter((x) => x.px < 25);
    check("dsp-training Version 3: ⭐ the built page's control floors are all 25px or more", f.length >= 5 && short.length === 0,
      short.map((x) => `${x.sel} ${x.prop}:${x.px}px`).join(" · ") || ("found " + f.length));
  }
}

// The tracker's own public pages, checked in CI: the header block in every library page that carries it,
// and the library page's hand-adapted copy (its .cplh rules and the .word class its Links button uses).
{
  const LIB = path.join(ROOT, "library");
  const START = "<!-- cpl-public-header:start", END = "<!-- cpl-public-header:end -->";
  const pages = fs.readdirSync(LIB, { withFileTypes: true }).filter((d) => d.isDirectory())
    .map((d) => path.join(LIB, d.name, "index.html")).filter((f) => fs.existsSync(f));
  let seen = 0;
  for (const f of pages) {
    const h = fs.readFileSync(f, "utf8"), a = h.indexOf(START), b = h.indexOf(END);
    if (a < 0 || b < a) continue;
    seen++;
    const fl = floors(h.slice(a, b)), short = fl.filter((x) => x.px < 25);
    check(`${path.relative(ROOT, f)}: ⭐ the public header's controls set a 25px floor`, fl.length >= 3 && short.length === 0,
      short.map((x) => `${x.sel} ${x.prop}:${x.px}px`).join(" · ") || ("found " + fl.length));
  }
  check("the header block is found on the library's pages (so the loop above checked something)", seen >= 5, "found " + seen);
  const idx = fs.readFileSync(path.join(LIB, "index.html"), "utf8");
  const fl = floors(idx).filter((x) => /\.cplh|\.word/.test(x.sel)), short = fl.filter((x) => x.px < 25);
  check("library/index.html: ⭐ its adapted header and its .word controls (Links among them) set a 25px floor",
    fl.length >= 4 && short.length === 0, short.map((x) => `${x.sel} ${x.prop}:${x.px}px`).join(" · ") || ("found " + fl.length));
}

// The matcher itself, on a fixed sample, so a broken regex cannot pass the checks above by finding nothing.
{
  const f = floors(".x{color:red}\ntd a{display:inline-block;min-height:24px}\n.tabs [role=\"tab\"]{min-height:25px}\np{min-height:10px}");
  check("the matcher finds a link's and a tab's floor and skips a paragraph",
    f.length === 2 && f[0].px === 24 && f[1].px === 25, JSON.stringify(f));
}

let pass = 0;
for (const [n, ok, why] of results) {
  console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  — " + why : ""));
  if (ok) pass++;
}
console.log(`\npublic_target_floor.test.js: ${pass}/${results.length} checks passed`);
process.exit(pass === results.length ? 0 : 1);
