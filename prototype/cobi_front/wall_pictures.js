/* The pictures on COBI's front, under On view (cobi_front.js, PICTURES): taken from the real pages, never drawn.
 *
 *   node prototype/cobi_front/wall_pictures.js [name ...]        (PLAYWRIGHT_CHROMIUM names a browser, as in scripts/a11y.js)
 *   OUT=<folder> keeps the pictures out of cobi_front/, to look at them first
 *
 * It serves this repository to a browser, opens each page and writes cobi_front/wall_<view>.webp. Run it again when one of
 * these pages changes its look. A picture is a file that stays, so it leaves out what changes or is not ours to keep:
 * every count, every student's name and photo, and anything read from the live tables. CPL Pathways has the large window,
 * and its card turns through the programs cobi_front.js features (FEATURED), so it has a picture of each one's page,
 * wall_cpl-pathways_<control number>.webp. Those pages read the program from the live table, which this script leaves
 * alone: it builds the same row from the committed record with the table's own builder (RECORD, below; needs python3).
 *
 * The typefaces come from Google Fonts, the one address outside this repository that it lets a page reach. Gelasio, which has
 * Georgia's widths, stands in for it where Georgia is not installed. */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, "../.."), PORT = +process.env.PORT || 8843;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };

/* Drawn text loses a trailing count ("Kinesiology (1,192)" reads "Kinesiology"), and a note in parentheses is left out. */
function namesOnly() {
  const plain = (t) => String(t).replace(/\s*\([\d,]+\)$/, "").replace(/^\(.*\)$/, ""), P = CanvasRenderingContext2D.prototype;
  ["fillText", "strokeText", "measureText"].forEach((k) => { const was = P[k]; P[k] = function (t) { return was.apply(this, [plain(t)].concat([].slice.call(arguments, 1))); }; });
}
/* at: the window the page is opened in. press: a control pressed first. from: the part that is kept, from the top left of this element.
   out: the width of the file, where it is not 1.4 times the part. css: what is left
   out, and the space that keeps a line of words clear of the crop at the common window widths: a picture is cut at 1/2.3 of its
   width beside the large one, and at 1/1.7 of it on a tablet or a phone. */
const SHOTS = {
  skyview: { url: "prototype/skyview.html", at: [1520, 1330], from: "#u-cvs", size: [1240, 924], quality: 0.45, before: namesOnly, css: "#u-legend-btn,.u-legend{display:none!important}" },
  commons: { url: "index.html#commons", at: [960, 900], from: "body", size: [960, 564], css: "#ccol-phase,.ccol-prog span,.ccol-open,#sbar-chip{display:none!important}.ccol-head{padding-bottom:57px!important}.ccol-prog{padding-top:0!important}.ccol-lc:nth-child(n+10){visibility:hidden}" },
  "credential-catalog": { url: "library/adopt/", at: [1040, 900], from: "body", size: [1040, 611], out: 1240, quality: 0.6, press: "[data-sort=field-most]", css: ".kpis,#ad-hero,.sel-row,.pick-btn .n,#ask,#review,#results>.results-bar,.grp-h .cnt,.cred>:not(h3):not(.meta),#sbar-chip{display:none!important}.grp-h{margin-top:14px!important}.cred:nth-child(n+5){visibility:hidden}" },
  "fact-sheet": { url: "fact-sheet/", at: [900, 900], from: "body", size: [900, 530], quality: 0.62, css: "#live-chip,#sbar-chip{display:none!important}#contents{margin-top:24px!important}h1{font-size:29.5px!important;line-height:42px!important}" },
  "public-library": { url: "library/", at: [900, 900], from: "body", size: [900, 530], css: "#lib-hero-photo,#lib-sig,.results{display:none!important}.hero{min-height:547px!important}" },
  sierra: { url: "sierra/", at: [1100, 900], from: "body", size: [1100, 647], css: ".s-try{margin-top:89px!important}" }
};
/* The programs the card turns through, as cobi_front.js names them: control number, title, college. */
const FEATURED = JSON.parse(/var FEATURED = (\[\[[\s\S]*?\]\]);/.exec(fs.readFileSync(path.join(ROOT, "cobi_front.js"), "utf8"))[1]);
const PAGE = { at: [960, 1200], from: "body", size: [960, 690], out: 1160, quality: 0.48, press: ".cplpf-as button", css: "#sbar-chip,.cplpy-have,.cplpy-sure{display:none!important}" };
FEATURED.forEach(([control, , college]) => { SHOTS["cpl-pathways_" + control] = Object.assign({ url: "index.html#cpl-pathways/college/" + encodeURIComponent(college) + "/record/" + control, record: control }, PAGE); });
/* Their rows of program_requirement_records, and those of every program their pathways stop at, as kb/_build_roep_display.py
   writes them, each from its committed record. */
const RECORD = `
import glob, json, os, re, sys
sys.dont_write_bytecode = True
sys.path[:0] = ["kb", "."]
import _build_roep_display as D
LADDERS, want = "kb/status/program_ladders/", set()
slugs = json.load(open(LADDERS + "index.json"))["colleges"]
for control, _, college in json.loads(sys.argv[1]):
    ways = [set(re.findall(r'"control_number": "(\\w+)"', json.dumps(w))) for w in json.load(open(LADDERS + slugs[college] + ".json"))["pathways"]]
    want |= {(college, n) for n in {control}.union(*[w for w in ways if control in w])}
def few(saved):
    for college, control in sorted(want - set(saved)):
        for path in glob.glob(os.path.join(D.COLLEGE_RECORDS, "*", "records", control + ".json")):
            folder, filed = os.path.dirname(os.path.dirname(path)), json.load(open(path))
            if filed["college"] == college:
                yield os.path.basename(folder) + "_" + control, path, filed, json.load(open(os.path.join(folder, "capture.json")))
D.college_records = lambda saved: list(few(saved))
json.dump([dict(college=p["college"], control_number=p["control_number"], program_title=p["title"], **{k: p[k] for k in ("award", "catalog_year", "source_url", "measure", "record", "display")})
           for p in D.build()["programs"] if (p["college"], p["control_number"]) in want], sys.stdout)
`;
/* What a program's page asks the live site for: the list of programs, here these few; the one it opens; the figures of the others. */
async function answer(c, rows) {
  const list = { at: new Date().toISOString(), colleges: rows.map((r) => r.college), awards: rows.map((r) => r.award), flags: [], rows: rows.map((r, i) => { const n = r.display.counts; return [i, r.control_number, r.program_title, i, null, n.here, n.adopt, n.consider, n.courses]; }) };
  const give = (r, body) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  await c.route((u) => u.pathname.endsWith("/kb/status/pathways_index.json"), (r) => give(r, list));
  await c.route((u) => u.pathname.endsWith("/program_requirement_records") && /^(eq|in)\./.test(u.searchParams.get("control_number") || ""), (r) => {
    const q = new URL(r.request().url()).searchParams, asked = q.get("control_number"), which = asked.slice(3).match(/\w+/g), here = rows.filter((x) => "eq." + x.college === q.get("college") && which.includes(x.control_number));
    give(r, asked.startsWith("eq.") ? here : here.map((x) => ({ control_number: x.control_number, figure: x.display.figure, counts: x.display.counts, careers: x.record.program.careers, degree_total: x.record.program.degree_total })));
  });
}
/* Georgia, where the machine has none: Gelasio under its name. */
async function georgia() {
  const r = await fetch("https://fonts.googleapis.com/css2?family=Gelasio:ital,wght@0,400;0,600;0,700;1,400&display=swap", { headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36" } });
  if (!r.ok) throw new Error("Google Fonts answered " + r.status);
  return (await r.text()).replace(/'Gelasio'/g, "Georgia").replace(/src: url/g, 'src: local("Georgia"), url');
}
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(f)] || "text/plain" }); r.end(e ? "" : b); }); });
  await new Promise((ok) => srv.listen(PORT, ok));
  const b = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {}), want = process.argv.slice(2);
  const names = Object.keys(SHOTS).filter((n) => !want.length || want.includes(n)), face = await georgia();
  const rows = names.some((n) => SHOTS[n].record) ? JSON.parse(execFileSync("python3", ["-c", RECORD, JSON.stringify(FEATURED)], { cwd: ROOT, maxBuffer: 1 << 28 })) : [];
  for (const name of names) {
    const s = SHOTS[name], c = await b.newContext({ viewport: { width: s.at[0], height: s.at[1] }, deviceScaleFactor: 2, colorScheme: "light", reducedMotion: "reduce" }), p = await c.newPage();
    await c.route((u) => u.hostname !== "localhost" && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), (r) => r.abort());
    if (s.record) await answer(c, rows);
    await p.addInitScript((t) => addEventListener("DOMContentLoaded", () => { const n = document.createElement("style"); n.textContent = t; document.head.appendChild(n); }), face);
    await p.addInitScript(() => { try { localStorage.setItem("cplFirstLight.optOut.v1", "1"); } catch (e) { /* no storage */ } });
    if (s.before) await p.addInitScript(s.before);
    await p.goto("http://localhost:" + PORT + "/" + s.url, { waitUntil: "load" });
    await p.waitForTimeout(5000);
    if (s.press) await p.click(s.press);
    if (s.css) await p.addStyleTag({ content: s.css });
    await p.waitForTimeout(800);
    await p.evaluate(() => document.fonts.ready);
    const wide = Math.round(s.out || Math.min(1500, s.size[0] * 1.4)), box = await p.locator(s.from).first().boundingBox(), png = await p.screenshot({ clip: { x: box.x, y: box.y, width: Math.min(box.width, s.size[0]), height: s.size[1] } });
    const webp = await p.evaluate(async ([src, w, h, q]) => { const i = new Image(); i.src = src; await i.decode(); const k = document.createElement("canvas"); k.width = w; k.height = h; const x = k.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, w, h); return k.toDataURL("image/webp", q).split(",")[1]; }, ["data:image/png;base64," + png.toString("base64"), wide, Math.round(wide * s.size[1] / s.size[0]), s.quality || 0.8]);
    const out = path.join(process.env.OUT || path.join(ROOT, "cobi_front"), "wall_" + name + ".webp");
    fs.writeFileSync(out, Buffer.from(webp, "base64"));
    console.log(name, fs.statSync(out).size, "bytes");
    await c.close();
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
