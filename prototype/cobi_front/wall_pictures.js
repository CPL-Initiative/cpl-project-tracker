/* The pictures on COBI's front, under On view (cobi_front.js, PICTURES): taken from the real pages, never drawn.
 *
 *   node prototype/cobi_front/wall_pictures.js [name ...]        (PLAYWRIGHT_CHROMIUM names a browser, as in scripts/a11y.js)
 *
 * It serves this repository to a browser, opens each page and writes cobi_front/wall_<view>.webp. Run it again when one of
 * these pages changes its look. A picture is a file that stays, so it leaves out what changes or is not ours to keep:
 * every count, every student's name and photo, and anything read from the live tables. CPL Pathways has the large window,
 * so its picture is a program's page, which fills it, and is taken larger than the rest.
 *
 * A machine without the pages' typefaces (Georgia, Playfair Display, Source Sans 3, Inter) draws stand-ins, so take the
 * pictures on one that has them. */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../.."), PORT = +process.env.PORT || 8843;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };

/* Drawn text loses a trailing count ("Kinesiology (1,192)" reads "Kinesiology"), and a note in parentheses is left out. */
function namesOnly() {
  const plain = (t) => String(t).replace(/\s*\([\d,]+\)$/, "").replace(/^\(.*\)$/, ""), P = CanvasRenderingContext2D.prototype;
  ["fillText", "strokeText", "measureText"].forEach((k) => { const was = P[k]; P[k] = function (t) { return was.apply(this, [plain(t)].concat([].slice.call(arguments, 1))); }; });
}
/* at: the window the page is opened in. press: a control pressed first. from: the part that is kept, from the top left of this element.
   out: the width of the file, where it is not 1.4 times the part. css: what is left
   out, and the space that keeps a line of words clear of the crop at the common window widths. */
const SHOTS = {
  skyview: { url: "prototype/skyview.html", at: [1520, 1330], from: "#u-cvs", size: [1240, 924], quality: 0.45, before: namesOnly, css: "#u-legend-btn,.u-legend{display:none!important}" },
  commons: { url: "index.html?front=old#commons", at: [1180, 900], from: "#tab-commons .ccol", size: [868, 511], css: "#ccol-phase{display:none!important}.ccol-frame{margin-top:-64px!important}.ccol-prog,.ccol-open{visibility:hidden!important}" },
  "cpl-pathways": { url: "index.html?front=old#cpl-pathways/college/San%20Diego%20Miramar%20College/record/05100", at: [1180, 1200], from: "#cpl-pathways-root .cplpf-band", size: [900, 706], out: 1500, quality: 0.7, press: ".cplpf-as button", css: ".cplpf-guide,.cplpw-rnote,.cplpy-have,.cplpy-path,.cplpf-big,.cplpyq .cplpf-word:not(.cplpyq-lead),#sbar-chip{display:none!important}.cplpf-lead{max-width:none!important}.cplpy-sheet{margin-top:-2px!important}" },
  "credential-catalog": { url: "library/adopt/", at: [900, 900], from: ".hero", size: [900, 530], quality: 0.62, press: "[data-sort=field-most]", css: ".kpi,.fold-intro,.sel-row,#pk-type,#pk-standing,#review,#results>.results-bar,.grp-h .cnt,.cred>:not(h3):not(.meta),#sbar-chip{display:none!important}.title-row{padding-top:10px!important}.filters{padding-bottom:20px!important}.grp-h{margin-top:9px!important}" },
  "fact-sheet": { url: "fact-sheet/", at: [900, 900], from: "body", size: [900, 530], quality: 0.62, css: "#live-chip,#sbar-chip{display:none!important}#contents{margin-top:40px!important}h1{font-size:29.5px!important;line-height:42px!important}" },
  "public-library": { url: "library/", at: [900, 900], from: "body", size: [900, 530], css: "#lib-hero-photo,#lib-sig,.results{display:none!important}.hero{min-height:470px!important}" },
  sierra: { url: "sierra/", at: [1100, 900], from: "body", size: [1100, 647], css: ".s-try{margin-top:89px!important}" }
};
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(f)] || "text/plain" }); r.end(e ? "" : b); }); });
  await new Promise((ok) => srv.listen(PORT, ok));
  const b = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {}), want = process.argv.slice(2);
  for (const name of Object.keys(SHOTS).filter((n) => !want.length || want.includes(n))) {
    const s = SHOTS[name], c = await b.newContext({ viewport: { width: s.at[0], height: s.at[1] }, deviceScaleFactor: 2, colorScheme: "light", reducedMotion: "reduce" }), p = await c.newPage();
    await c.route((u) => u.hostname !== "localhost", (r) => r.abort());
    await p.addInitScript(() => { try { localStorage.setItem("cplFirstLight.optOut.v1", "1"); } catch (e) { /* no storage */ } });
    if (s.before) await p.addInitScript(s.before);
    await p.goto("http://localhost:" + PORT + "/" + s.url, { waitUntil: "load" });
    await p.waitForTimeout(5000);
    if (s.press) await p.click(s.press);
    if (s.css) await p.addStyleTag({ content: s.css });
    await p.waitForTimeout(800);
    const wide = Math.round(s.out || Math.min(1500, s.size[0] * 1.4)), box = await p.locator(s.from).first().boundingBox(), png = await p.screenshot({ clip: { x: box.x, y: box.y, width: Math.min(box.width, s.size[0]), height: s.size[1] } });
    const webp = await p.evaluate(async ([src, w, h, q]) => { const i = new Image(); i.src = src; await i.decode(); const k = document.createElement("canvas"); k.width = w; k.height = h; const x = k.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, w, h); return k.toDataURL("image/webp", q).split(",")[1]; }, ["data:image/png;base64," + png.toString("base64"), wide, Math.round(wide * s.size[1] / s.size[0]), s.quality || 0.8]);
    const out = path.join(process.env.OUT || path.join(ROOT, "cobi_front"), "wall_" + name + ".webp");
    fs.writeFileSync(out, Buffer.from(webp, "base64"));
    console.log(name, fs.statSync(out).size, "bytes");
    await c.close();
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
