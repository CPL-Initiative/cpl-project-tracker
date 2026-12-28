// CPL Pathways UI pass (S367, after Open Asks Sheet 65 card 2 lifted the ledger hold).
//
// Guards what the pass changed, each a failure the sweep cannot see:
//   (a) the record's provenance line never repeats "college's": the custom_html
//       platform read "Long Beach City College's college's own catalog pages reading
//       procedure", visible once the table served Long Beach City;
//   (b) controls are words, with no border and no fill. On the pages in the approved
//       mock's shape they are blue with no underline until a pointer or the keyboard
//       reaches them (Sam, 2026-12-27: "take off the underlines on the links and just
//       rely on the blue to indicate clickable"), and in a choice the option in use is
//       in weight. The hand-drawn maps, the bachelor's cards and their panels follow
//       the same rule, since the pathway page's last stops open them;
//   (c) the Student / College toggle is a labeled group whose buttons carry
//       aria-pressed, and a click moves it (never color alone);
//   (d) no emoji stands in a control label or a section heading of the directory
//       card (the plain-words rule);
//   (e) a hand-drawn map is read whole: a course's title wraps instead of ending in
//       an ellipsis, a section fits a 320px screen, and its exam buttons are 24px.

const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");

const dom = new JSDOM(`<body><div id="cpl-pathways-root"></div></body>`, { runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
["requestAnimationFrame"].forEach(function (k) { if (!w[k]) w[k] = function (cb) { return setTimeout(cb, 0); }; });
w.eval(ROEP);
w.eval(SRC);
DRIVE.withPage(w);
const T = w.CPL_PATHWAYS_TAB;
const root = w.document.getElementById("cpl-pathways-root");

let asked = null;
// ── (a) ──
{
  const base = w.CPL_PATHWAYS_ROEP.programs[0];
  const rec = JSON.parse(JSON.stringify(base));
  rec.college = "Long Beach City College";
  rec.platform = "custom_html";
  w.CPL_SESSION = { get: () => ({ email: "reviewer@example.edu" }), isFresh: () => true };
  T._renderRoepProgram(root, rec);
  delete w.CPL_SESSION;
  asked = root.querySelector("a.cplpw-rask");
  const row = [...root.querySelectorAll(".cplpw-rchecks > div")].find((x) => x.querySelector("dt").textContent === "Read by"), line = row ? row.querySelector("dd").textContent : "";
  check("(a) the custom_html provenance is one plain phrase", line === "Catalog pages reading procedure", line);
  check("(a) and nothing on the page reads \"college's college's\"", !/college['’]s college['’]s/i.test(root.textContent) && root.textContent.includes("Long Beach City College"));
}

// ── (b) the injected rules ──
function rule(sel) {
  const css = Array.from(w.document.querySelectorAll("style")).map((s) => s.textContent).join("\n");
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp("(?:^|[}\\n\"])\\s*" + esc + "\\s*\\{([^}]*)\\}").exec(css);
  return m ? m[1] : null;
}
{
  // the record view's CSS is injected when a record renders (above); the tab's own CSS
  // when the tab activates.
  T.activate();
  const css = Array.from(w.document.querySelectorAll("style")).map((x) => x.textContent).join("\n").split("\n");
  const said = (cls) => css.filter((x) => x.includes("." + cls)), F = "cplpf-word";
  const quiet = (cls) => said(cls).some((x) => /border:\s*0/.test(x) && /background:\s*none/.test(x) && /text-decoration:\s*none/.test(x) && /min-height:\s*24px/.test(x) && /var\(--cobalt\)/.test(x))
    && said(cls).some((x) => /:hover/.test(x) && /text-decoration:\s*underline/.test(x)) && said(cls).some((x) => /:focus-visible/.test(x) && /text-decoration:\s*underline/.test(x));
  check("(b) a word on a program's page is blue, with an underline on hover and on keyboard focus alone", quiet(F), said(F));
  check("(b) so are the words the course cards and sidebars carry", ["cplpw-rcadopt", "cplpw-cvc", "cplpw-rgo", "cplpw-cside-close", "cplpw-gbar-close", "cplpw-rcerts-open", "cplpw-rassist"].every(quiet),
    ["cplpw-rcadopt", "cplpw-cvc", "cplpw-rgo", "cplpw-cside-close", "cplpw-gbar-close", "cplpw-rcerts-open", "cplpw-rassist"].filter((x) => !quiet(x)));
  check("(b) Ask Sierra is one of them", !!asked && asked.classList.contains(F), asked && asked.className);
  const on = said(F).filter((x) => /\.cplpf-word\[aria-pressed=true\] \{ color:var\(--text-strong\)/.test(x))[0];
  check("(b) in a choice the option in use is in weight", !!on && /font-weight:\s*700/.test(on), on);
  // The hand-drawn maps, the bachelor's cards and their panels state the rule once, for every word they carry.
  const once = css.filter((x) => /\.cplpw-pdfbtn, /.test(x) && !/:hover/.test(x))[0] || "", back = css.filter((x) => /\.cplpw-pdfbtn:hover, /.test(x))[0] || "";
  const older = [".cplpw-pdfbtn", ".cplpw-oppact", ".cplpw-dsrc a", ".cplpw-outword", ".cplpw-panel-close", ".cplpw-panel-body a", ".cplpw-outsrc a", ".cplpw-qa .go", ".cplpw .cpladp-chip", ".cplpw-panel .cpladp-send", ".cplccr .ccr-vt:not(.on)"];
  check("⭐ (b) every word on a hand-drawn map, a bachelor's card or its panel rests with no underline", /text-decoration:\s*none/.test(once) && older.every((x) => (once + ",").includes(x + ",") || once.includes(x + " {")), [older.filter((x) => !(once.includes(x + ",") || once.includes(x + " {"))), once]);
  check("⭐ (b) and gets it back from a pointer and from the keyboard", /text-decoration:\s*underline/.test(back) && older.every((x) => back.includes(x + ":hover") && back.includes(x + ":focus-visible")), back);
  const rules = [...css.join("\n").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
  const again = rules.filter(([sel, body]) => /text-decoration:\s*underline/.test(body)
    && sel.split(",").map((x) => x.trim()).some((x) => older.some((o) => x === o || x === o.replace(/:not\(.*/, ""))));
  check("⭐ (b) no rule of theirs draws it at rest again", !again.length, again);
}

// ── (e) a hand-drawn map is read whole ──
{
  const t = rule(".cplpw-course .t"), row = rule(".cplpw-course");
  check("⭐ (e) a course's title on a hand-drawn map wraps, and is never cut short", !!t && !/ellipsis|nowrap|overflow:\s*hidden/.test(t) && /flex-wrap:\s*wrap/.test(row), [t, row]);
  check("(e) a section of it never asks for more room than the screen has", /minmax\(min\(100%, 320px\), 1fr\)/.test(rule(".cplpw-sections")), rule(".cplpw-sections"));
  check("(e) its exam buttons are 24px targets", /min-height:\s*24px/.test(rule(".cplpw-course .how.clep")), rule(".cplpw-course .how.clep"));
}

// ── (c) + (d) the Student / College toggle ──
{
  const ccr = {
    articulated: [{ subj: "FIPT", num: "105", title: "Fire Behavior and Combustion", certs: ["State Fire Training Cert"],
      ref: { kind: "CCR", id: "FIRE M1268", title: "Fire Behavior and Combustion" }, agree: 3, peers: ["Butte College"], flag: null }],
    units_total: 3, opportunities: [],
  };
  const box = T._renderCcrViews({ college: "San Diego Miramar College" }, ccr);
  w.document.body.appendChild(box);
  const tog = box.querySelector(".ccr-toggle");
  const bs = Array.from(box.querySelectorAll(".ccr-toggle .ccr-vt"));
  check("(c) the toggle is a labeled group", !!tog && tog.getAttribute("role") === "group" && !!tog.getAttribute("aria-label"));
  check("(c) each button carries aria-pressed, the student view pressed", bs.length === 2
    && bs[0].getAttribute("aria-pressed") === "true" && bs[1].getAttribute("aria-pressed") === "false");
  bs[1].dispatchEvent(new w.Event("click", { bubbles: true }));
  check("(c) a click moves it", bs[0].getAttribute("aria-pressed") === "false" && bs[1].getAttribute("aria-pressed") === "true"
    && box.classList.contains("view-college"));
  const vt = rule(".cplccr .ccr-vt");
  check("(c) its buttons are blue words, no fill, with no underline at rest", !!vt && /background:\s*none/.test(vt) && /color:\s*var\(--cobalt\)/.test(vt) && !/text-decoration/.test(vt) && /min-height:\s*24px/.test(vt), vt);
  const vton = rule(".cplccr .ccr-vt.on");
  check("(c) the view in use is marked in weight, never a fill", !!vton && /font-weight:\s*700/.test(vton) && !/background/.test(vton), vton);
  const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/u;
  check("(d) no emoji in the toggle's labels", bs.every((b) => !EMOJI.test(b.textContent)), bs.map((b) => b.textContent));
}
{
  // the directory card's two section headings
  check("(d) no emoji before the directory card's section headings",
    !/"k", "(📘|🎖)/u.test(SRC) && !/ccrVtBtn\("(🎓|🏛)/u.test(SRC));
}

let failed = 0;
for (const [name, ok, why] of results) {
  if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
}
console.log((results.length - failed) + "/" + results.length + " CPL Pathways UI pass checks passed");
if (failed) process.exit(1);
