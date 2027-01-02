// In the dark a clickable word is white (Sam, January 1, 2027: "on the dark mode, the blue font doesn't look good to me, better to have it white...").
// A word takes --link-text: the cobalt in the light, white in the dark. An edge, a ring, a bar, a line or a check box keeps --cobalt. What this guards:
//   (1) the role: the cobalt in the light, white in both dark blocks, and no blue again; the two dashboard files stay one;
//   (2) no script, sheet or page the site serves gives a word a role that is blue in the dark, in COBI or on a page with a dark look of its own;
//   (3) a published Library piece keeps its own sheet: library/piece_header.js turns its words white, and its edges and rings keep their blue;
//   (4) the reading itself: it finds a blue word planted in a rule, a script, a style attribute or a drawing, and leaves an edge, a ring and a fill alone.
// What a reader sees is measured in a browser: npm run a11y -- --dark reports a blue word on a dark ground (scripts/a11y.js, blueWord).
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0, bad = 0;
const check = (name, ok, why) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  -> " + JSON.stringify(why || "").slice(0, 900))); };

/* One definition of a blue word for this reading and the browser's: blueWord in scripts/a11y.js. A navy or a slate under half strength is left out here, since
   a sheet does not say what it stands on: a navy word stands on a light chip, and the browser's reading, which sees the ground, catches one that does not. */
const blueWord = new Function("return " + (/function blueWord\([^]*?\n\}/.exec(read("scripts/a11y.js")) || ["null"])[0])();
function isBlue(v) {
  const t = String(v || "").trim(), m = /^#(?:([0-9a-f])([0-9a-f])([0-9a-f])|[0-9a-f]{6})\b/i.exec(t), c = m && m[1] ? "#" + [1, 2, 3].map((i) => m[i] + m[i]).join("") : m ? m[0] : t;
  const top = m ? Math.max(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))) : Math.max(...(t.match(/\d+/g) || [0]).slice(0, 3).map(Number));
  return (m || /^rgba?\(/.test(t)) && top > 140 && blueWord(c, "#000000");
}
const bare = (css) => css.replace(/\/\*[^]*?\*\//g, " ");
/* Every innermost block of a sheet, with the chain of selectors over it. */
function blocks(css) {
  const out = [], stack = []; let buf = "";
  for (const c of bare(css)) {
    if (c === "{") { stack.push(buf.trim()); buf = ""; }
    else if (c === "}") { if (stack.length) { if (buf.trim()) out.push([stack.join(" "), buf]); stack.pop(); } buf = ""; }
    else if (c === ";" && !stack.length) buf = "";
    else buf += c;
  }
  return out;
}
const roles = (body) => { const o = {}; for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) o[m[1]] = m[2].trim(); return o; };
const isDark = (sel) => /data-theme=["']?dark|u-dark|prefers-color-scheme:\s*dark|:not\(\[data-theme=["']?light/.test(sel) && !/print/.test(sel);
/* The roles as the dark look leaves them: every role the blocks define, the dark ones on top; null where nothing is dark. */
function inDark(list) { const light = {}, dark = {}; list.forEach(([sel, body]) => { if (/print/.test(sel)) return; const r = roles(body); isDark(sel) ? Object.assign(dark, r) : Object.keys(r).forEach((k) => { if (!(k in light)) light[k] = r[k]; }); }); return Object.keys(dark).length ? Object.assign(light, dark) : null; }
const darkRoles = (css) => inDark(blocks(css)), inLight = (list) => list.reduce((o, [sel, body]) => (/print/.test(sel) || isDark(sel) ? o : Object.assign(roles(body), o)), {});
/* A script keeps its sheet in strings: joined, and a named string put where its name stands, each innermost pair of braces is a rule, its selector before it. */
function scriptRoles(js, light) {
  const one = bare(js).replace(/\\(["'])/g, "'").replace(/["'`]\s*\+\s*["'`]/g, ""), named = {}, list = [];
  for (const m of one.matchAll(/(?:var|const|let)\s+(\w+)\s*=\s*"([^"]*--[^"]*)"/g)) named[m[1]] = m[2];
  const t = one.replace(/["'`]\s*\+\s*([A-Za-z_]\w*)\s*\+\s*["'`]/g, (all, k) => named[k] || "");
  for (let end = t.indexOf("}"), open; end >= 0; end = t.indexOf("}", end + 1)) {
    open = t.lastIndexOf("{", end); if (open < 0 || end - open > 6000) continue;
    const body = t.slice(open + 1, end); if (body.includes("--") && !body.includes("}")) list.push([t.slice(Math.max(0, open - 300), open).split(/[{}]/).pop(), body]);
  }
  const R = light ? inLight(list) : inDark(list) || list.reduce((o, [, body]) => Object.assign(o, roles(body)), {});
  for (const m of js.matchAll(/setProperty\(\s*["'](--[\w-]+)/g)) R[m[1]] = "";   // set while the page runs: the browser's reading answers for it
  return R;
}
function resolve(v, R, depth) {
  const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*([^]*))?\)$/.exec(String(v).replace(/\s*!important\s*$/, "").trim());
  if (!m || depth > 9) return String(v).trim();
  return m[1] in R ? resolve(R[m[1]], R, (depth || 0) + 1) : m[2] ? resolve(m[2], R, (depth || 0) + 1) : "";
}
/* The colors a file gives to words: a color: in a rule, a style attribute or a string of CSS; style.color = "..."; color: "..." in an object; and the fill
   of a drawing's text. accent-color, border-color and their like are edges and boxes; the letter or dash before "color" tells them apart. */
const pale = (v) => { const m = /^#(?:([0-9a-f])([0-9a-f])([0-9a-f])|([0-9a-f]{6}))\b/i.exec(v || ""); if (!m) return false; const h = m[4] || [1, 2, 3].map((i) => m[i] + m[i]).join(""); return [0, 2, 4].every((i) => parseInt(h.slice(i, i + 2), 16) > 200); };
function wordColors(src) {
  const named = {}; for (const m of src.matchAll(/(?:var|const|let)\s+(\w+)\s*=\s*["'](var\([^"']*\)|#[0-9a-f]{3,6})["']/gi)) named[m[1]] = m[2];   // "color:" + LINK + ";" reads as the color LINK names
  const text = src.replace(/["'`][ \t]*\+[ \t]*(\w+)(?=\s*\+)/g, (all, k) => (named[k] ? named[k] + '"' : all));
  const out = [], at = (i) => text.slice(0, i).split("\n").length, t = text.replace(/\/\*[^]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  // a chip that carries its own light ground keeps its blue, and a mark drawn before a title is no word: both stand in the color's own rule or style attribute
  const rule = (i) => t.slice(Math.max(t.lastIndexOf("{", i), t.lastIndexOf("style=", i)), i + 300).split("}")[0], mark = (r) => { const c = /content\s*:\s*\\?["']([^"'/]*)/.exec(r); return !!c && !/[a-z0-9]/i.test(c[1].replace(/\\+[0-9a-f]{4}/gi, "")); };
  const spared = (i) => { const r = rule(i); return mark(r) || pale((/background(?:-color)?\s*:\s*(#\w+)/i.exec(r) || [])[1]); };
  const value = (i) => { let d = 0, j = i; for (; j < t.length && j < i + 240; j++) { const c = t[j]; if (c === "(") d++; else if (c === ")") { if (!d) break; if (!--d) { j++; break; } } else if (!d && /[;}"'`\n,]/.test(c)) break; } return t.slice(i, j); };
  for (const m of t.matchAll(/(?<![-\w])color["']?\s*[:=]\s*(?:\\?["'`]\s*)?(?=var\(|#)/g)) if (!spared(m.index)) out.push([at(m.index), value(m.index + m[0].length)]);
  for (const m of t.matchAll(/<(?:text|tspan)\b[^>]*?\bfill\s*[=:]\s*\\?["']?(?=var\(|#)/g)) out.push([at(m.index), value(m.index + m[0].length)]);
  for (const m of t.matchAll(/(?:^|[\s,}])(?:text|tspan)[\w .#:>-]*\{[^}]*?(?<![-\w])fill\s*:\s*(?=var\(|#)/g)) out.push([at(m.index), value(m.index + m[0].length)]);
  return out;
}
/* The other way round. An edge, a ring, a bar or a fill that takes a word's role turns white with the word, and so does one drawn in currentColor in the
   word's own rule: L holds the roles of the light look, R those of the dark one. */
const ROLE = new RegExp("var\\(" + [1, 2, 3, 4].reduce((p) => "(?:[^()]|\\(" + p + "*\\))", "[^()]") + "*\\)|currentcolor", "gi");
function whiteEdges(text, L, R) {
  const t = bare(text).replace(/\\(["'])/g, "'").replace(/["'`]\s*[,+]\s*["'`]/g, ""), out = [], turned = (v) => isBlue(resolve(v, L)) && /^#f{3}(?:f{3})?$/i.test(resolve(v, R));
  for (const [all, body] of t.matchAll(/\{([^{}]*)\}/g)) {
    const word = turned((/(?<![-\w])color\s*:\s*([^;]*)/.exec(body) || [])[1] || "");
    for (const [edge, v] of body.matchAll(/(?<![-\w])(?:border|outline|background|box-shadow|accent-color|stroke)[\w-]*\s*:\s*([^;"'`]*)/g))
      if ((v.match(ROLE) || []).some((c) => (/^c/i.test(c) ? word : turned(c)))) out.push(edge.trim().slice(0, 90));
  }
  return out;
}
const blueWords = (text, R) => wordColors(text).filter(([, v]) => isBlue(resolve(v, R))).map(([line, v]) => line + ": " + v.slice(0, 60));

// ── (1) the role ─────────────────────────────────────────────────────────────
const HTMLS = ["CPL_Dashboard.html", "index.html"], SRC = HTMLS.map(read);
check("(1) the two dashboard files are one", SRC[0] === SRC[1]);
const SHEET = (SRC[1].match(/<style[^>]*>[^]*?<\/style>/g) || []).map((s) => s.replace(/^<style[^>]*>|<\/style>$/g, "")).join("\n"), ROOTS = blocks(SHEET).filter(([sel, body]) => /^(@media[^)]*\)\s*)?:root\S*$/.test(sel) && /--cobalt\s*:/.test(body));
const LIGHT = roles((ROOTS.find(([sel]) => sel === ":root") || ["", ""])[1]), DARKS = ROOTS.filter(([sel]) => isDark(sel));
check("(1) in the light a clickable word is the cobalt itself", /^#[0-9A-F]{6}$/i.test(LIGHT["--link-text"] || "") && LIGHT["--link-text"] === LIGHT["--cobalt"], LIGHT["--link-text"]);
check("(1) the device's dark and the reader's dark both name the role", DARKS.length === 2, DARKS.map(([s]) => s));
DARKS.forEach(([sel, body]) => { const v = roles(body); check("(1) white, and no blue: " + sel.slice(0, 60), v["--link-text"] === "#FFFFFF" && !isBlue(v["--link-text"]) && isBlue(v["--cobalt"]), v["--link-text"]); });
check("(1) on paper a word keeps its blue", /@media print \{[^@]*--link-text: var\(--cobalt\)/.test(SHEET));

// ── (2) what the site serves ────────────────────────────────────────────────
const RULES = read(".github/pages_allowlist.txt").split("\n").map((l) => /^(publish\??|withhold)\s+(\S+)/.exec(l)).filter(Boolean);
const under = (f, p) => f === p || f.startsWith(p.replace(/\/$/, "") + "/"), PUB = RULES.filter((r) => r[1] !== "withhold").map((r) => r[2]), OFF = RULES.filter((r) => r[1] === "withhold" && !r[2].includes("*")).map((r) => r[2]);
const PUBSET = new Set(PUB), DIRS = PUB.filter((p) => !/\.\w+$/.test(p));
const SERVED = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 }).split("\0").filter((f) => /\.(js|css|html)$/.test(f) && (PUBSET.has(f) || DIRS.some((d) => under(f, d))) && !OFF.some((p) => under(f, p)) && fs.existsSync(path.join(ROOT, f)));
/* A published Library piece is written by its publisher and answers to (3). */
const PIECE = /^library\/(?!adopt\/|cpl-opportunity\/)[^/]+\/.*\.html$/, DATA = /(_data|\.min)\.js$|^unified_courses_|\/jszip/;
/* These four turn white in a change of their own, and are read from the day they name the role. */
const NEXT = new Set(["cpl_funding.js", "college_activity.js", "team_phrases.js", "team_phrase_header.js"]);
/* A film's stage is a light picture in both looks, so its blue words stand on white; and the map's legend shows the star itself, a mark. */
const LEFT = { "var(--stage-blue)": /^prototype\/\w+_video\//, "#0047AB": /^prototype\/(ccr_atlas_graph\.js|skyview\.html)$/ };
const COBI = Object.assign({}, LIGHT, roles(DARKS[1] ? DARKS[1][1] : "")), faults = [];
/* A script in a folder of its own runs on that folder's page, in that page's roles; the funding page is light alone. */
const HOSTS = { "funding-model/": "funding-model/index.html", "library/": "library/adopt/index.html" }, sheets = (t) => (t.match(/<style[^>]*>[^]*?<\/style>/g) || []).join("\n").replace(/<\/?style[^>]*>/g, "\n");
const host = (f) => Object.keys(HOSTS).filter((d) => f.startsWith(d)).map((d) => darkRoles(sheets(read(HOSTS[d]))))[0];
let scripts = 0, pages = 0; const edges = [], READ = SERVED.filter((f) => !PIECE.test(f) && !DATA.test(f));
/* A role that one of COBI's scripts defines and another names (the Commons' look, the CIP crosswalk) counts as its own script leaves it: known by its prefix,
   since --link alone means one thing in one script and nothing in the next. */
const SHARED = [true, false].map((light) => READ.filter((f) => /^[^/]+\.js$/.test(f)).reduce((o, f) => Object.assign(Object.fromEntries(Object.entries(scriptRoles(read(f), light)).filter(([k]) => /^--(?:cmn|cipx|cst|fig)-/.test(k))), o), {}));
READ.forEach((f) => {
  const t = read(f), js = f.endsWith(".js"), on = js ? host(f) : f.endsWith(".css") ? darkRoles(t) : darkRoles(sheets(t));
  if (on === null || (NEXT.has(f) && !t.includes("--link-text"))) return;   // nothing is dark there, so nothing is blue in the dark; or its change is not in yet
  js ? scripts++ : pages++;
  const dark = js ? Object.assign({}, on ? {} : SHARED[1], scriptRoles(t), on || COBI) : on, light = js ? Object.assign({}, on ? {} : SHARED[0], scriptRoles(t, true), on ? {} : LIGHT) : inLight(blocks(f.endsWith(".css") ? t : sheets(t)));
  blueWords(t, dark).filter((w) => !(LEFT[w.replace(/^\d+: /, "")] || /^$/).test(f)).forEach((w) => faults.push(f + ":" + w));
  whiteEdges(t, light, dark).forEach((e) => edges.push(f + ": " + e));
});
check("(2) it read COBI's scripts and the pages with a dark look of their own", scripts > 150 && pages > 15, [scripts, pages]);
check("(2) no served file gives a word a color that is blue in the dark", !faults.length, faults);
check("(2) no served file turns an edge, a ring, a bar or a fill white with the word beside it", !edges.length, edges);
/* The daily run writes parts of both dashboard files again, from its own text and from the activity card's template: an old color left there would come back. */
const DAILY = ["excel_to_dashboard.py", "college_activity_template.html"], back = DAILY.flatMap((f) => blueWords(read(f), COBI).map((w) => f + ":" + w));
check("(2) the daily run writes no blue word back into the dashboard files", DAILY.every((f) => /var\(--link-text\)/.test(read(f))) && !back.length, back);
/* A script of COBI's that another page runs too: that page may hold no such role, and a word whose role is missing takes the color of the text around it. So the
   role the word had before stands behind the new one. The funding page brings in a college's outlook this way, while it runs. */
const BARE = /var\(--(?:link-text|light-blue-text)\s*\)/, near = (f, s) => [s, path.join(path.dirname(f), s)].map(path.normalize).find((p) => fs.existsSync(path.join(ROOT, p)));
const lost = [], shared = new Set();
SERVED.filter((f) => f.endsWith(".html") && !HTMLS.includes(f)).forEach((f) => {
  const t = read(f), look = t + [...t.matchAll(/<link[^>]*href=["']([^"':]+\.css)/g)].map((m) => near(f, m[1])).filter(Boolean).map(read).join(""), todo = [...t.matchAll(/<script[^>]*\bsrc=["']([^"':?]+\.js)/g)].map((m) => near(f, m[1])), seen = new Set();
  while (todo.length) { const s = todo.pop(); if (!s || seen.has(s) || DATA.test(s)) continue; seen.add(s); const js = read(s); for (const m of js.matchAll(/loadScript\w*\(\s*["']([\w./-]+\.js)["']/g)) todo.push(near(s, m[1])); if (/--link-text/.test(js)) shared.add(s); if (BARE.test(js) && !/--link-text\s*:/.test(look)) lost.push(f + " runs " + s); }
});
check("(2) a script that another page runs too keeps the role its words had behind the new one", ["map_links.js", "resource_links.js"].every((s) => shared.has(s)) && !lost.length, lost.length ? lost : [...shared]);

// ── (3) the published Library pieces ─────────────────────────────────────────
const HEAD = read("library/piece_header.js"), NIGHT = (/CSS \+= '(@media screen\{:where[^]*?)';\n/.exec(HEAD) || [])[1] || "";
check("(3) inside a piece the roles of its words turn white, on a screen alone", /^@media screen\{/.test(NIGHT) && ["--link", "--seal-text", "--cpl-chip", "--cplh-link", "--sierra-bar-link"].every((r) => NIGHT.includes(r + ":var(--link-text)")) && /--link-text:#FFFFFF/.test(NIGHT), NIGHT.slice(0, 200));
check("(3) a plain link, a tab, a tag and a step's number turn white too", ["body a,", ".tag.t1", ".tabs [role=\"tab\"]:not([aria-selected=\"true\"])", ".num", ":is(.steps li,.glance li)::before"].every((s) => NIGHT.includes(s)), NIGHT);
check("(3) an edge, a ring and a box keep the blue they had", ["outline-color:var(--sierra-bar-focus,var(--link-mark))", "border-color:var(--link-mark)", "border-right-color:var(--link-mark)", "var(--chip-mark)", "border-top-color:var(--seal-mark)"].every((s) => NIGHT.includes(s)), NIGHT);

// ── (4) the reading, on planted words ────────────────────────────────────────
const R0 = { "--cobalt": "#7DA1D4", "--link-text": "#FFFFFF", "--near": "var(--cobalt)", "--navy": "#002F6D" };
[["a rule", "a { color: var(--cobalt); }"], ["a rule on one line", ".x{font-weight:600;color:var(--cobalt)}"], ["a string of CSS in a script", "'.x{color:var(--cobalt);border:0}'"], ["a style attribute", '<b style="color:var(--cobalt)">'],
  ["a script's own style", 'el.style.color = "var(--cobalt)";'], ["a color a script names first", 'var INK = "var(--cobalt)"; css = ".x{color:" + INK + ";border:0}";'], ["an object", '{ color: "var(--cobalt)" }'], ["a role that names it", "a{color:var(--near)}"], ["a fallback that is used", "a{color:var(--gone, var(--cobalt))}"], ["a hex", "a{color:#7DA1D4}"],
  ["a drawing's word", '<text x="1" fill="var(--cobalt)">'], ["a drawing's word in a rule", ".map text{fill:var(--cobalt)}"]].forEach(([what, css]) => check("(4) it finds the blue word in " + what, blueWords(css, R0).length === 1, css));
[["an edge", "a{border-color:var(--cobalt)}"], ["a ring", "a:focus-visible{outline:2px solid var(--cobalt)}"], ["a fill", ".bar{background:var(--cobalt)}"], ["a check box", "input{accent-color:var(--cobalt)}"], ["a drawing's shape", '<rect fill="var(--cobalt)">'],
  ["a mark before a title", 'h1::before{content:"\\25C6";color:var(--cobalt)}'], ["a chip with a light ground of its own", ".chip{color:#2563eb;background:#eff6ff}"], ["a word in the new role", "a{color:var(--link-text, var(--cobalt))}"], ["a navy word on its light patch", "b{color:var(--navy)}"], ["a comment", "/* a{color:var(--cobalt)} */"]].forEach(([what, css]) => check("(4) it leaves " + what + " alone", !blueWords(css, R0).length, blueWords(css, R0)));
const L0 = { "--cobalt": "#0047AB", "--link-text": "#0047AB", "--word": "var(--link-text)" }, R1 = Object.assign({ "--word": "var(--link-text)" }, R0);
[["a chosen tab's line", ".t[aria-current=true]{border-bottom-color:var(--word)}"], ["a dotted line in the word's color", "'.a{color:var(--link-text);font-weight:600;',\n 'border-bottom:1px dotted currentColor;}'"], ["a ring", "a:focus-visible{outline:2px solid var(--link-text, var(--cobalt))}"]].forEach(([what, css]) => check("(4) it finds " + what + " that turns white with the word", whiteEdges(css, L0, R1).length === 1, css));
[["an edge in the cobalt", ".t{color:var(--link-text);border:1px solid var(--cobalt)}"], ["an edge in the color of a plain word", ".t{color:var(--muted);border:1px solid currentColor}"], ["an edge with the blue before the word's role", ".t{border:1px solid var(--cobalt, var(--gone, var(--link-text)))}"]].forEach(([what, css]) => check("(4) it leaves " + what + " alone", !whiteEdges(css, L0, R1).length, css));
const OWN = `"#t{--w:#0D5BC6;}" + ":root[data-theme=\\"dark\\"] #t{" + NIGHT + "}.x{color:var(--w)}"; var NIGHT = "--w:`;
check("(4) a script's own role counts as its dark look leaves it", blueWords(OWN + 'var(--cobalt);";', Object.assign(scriptRoles(OWN + 'var(--cobalt);";'), R0)).length === 1 && !blueWords(OWN + 'var(--link-text);";', Object.assign(scriptRoles(OWN + 'var(--link-text);";'), R0)).length);
check("(4) a role turned blue again is caught", isBlue("#7DA1D4") && isBlue("#8DBDF5") && isBlue("rgb(125, 161, 212)") && !isBlue("#FFFFFF") && !isBlue("#ECE9E2") && !isBlue("#E3EAF4") && !isBlue("#002F6D"));
const PLANT = ":root{--cobalt:#0047AB;--link:#0047AB}:root[data-theme=\"dark\"]{--cobalt:#7DA1D4;--link:#7DA1D4}a{color:var(--link)}";
check("(4) and so is a page whose dark look keeps a blue link", blueWords(PLANT, darkRoles(PLANT)).length === 1 && darkRoles("a{color:#0047AB}") === null);

console.log(`\n${n - bad}/${n} checks passed`);
process.exit(bad ? 1 : 0);
