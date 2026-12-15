// Export to PDF and Export to Word on a Library page or draft (SC, in Sam's session, 2026-12-15: "i had asked for PDF
// and Word export buttons, but those don't appear"; lane docs/reference/lanes/library.md, S819). library_export.js
// does the work for library.js's two words. Guards:
//   A. blocks() reads the page in order: headings by level, paragraphs, list items (their list and depth), a table's
//      header row, a link's address resolved from the page's folder, a picture with its description; and it leaves out
//      the contents nav, scripts, buttons, hidden parts and a picture with an empty description;
//   B. a figure and its label set side by side in the markup take a line break, and running prose does not;
//   C. ⭐ the Word file is a real .docx whose headings carry Word's heading styles, whose list items are list
//      paragraphs, whose table marks its header row, whose links are hyperlinks and whose picture carries its
//      description (the structure a screen reader needs);
//   D. the file is named YYYYMMDD_Title.ext, the team's rule;
//   E. ⭐ the page handed to the print window carries no script, and the frame that prints it allows no script;
//   F. a picture's size is read from its own bytes.
//
// Run: node tests/library_export.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const X = require("../library_export.js");
const docx = require("../docx.min.js");
const JSZip = require("../jszip.min.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

// A 2 by 1 PNG.
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAADElEQVR4nGNgYGAAAAAEAAH2FzhVAAAAAElFTkSuQmCC";
const PAGE = '<!doctype html><html lang="en"><head><title>Module 3.3</title><script>var a=1;</script><style>p{color:red}</style></head><body>' +
  '<nav aria-label="Contents"><ul><li><a href="#h-a">Steps</a></li></ul></nav><main>' +
  '<h1>Module 3.3 &amp; Counseling</h1><p>Faculty <strong>review</strong> each <a href="guide.html">request</a>.</p>' +
  '<div class="facts"><div class="fact"><b>12</b><span>colleges</span></div></div>' +
  '<h2 id="h-a">Steps</h2><ol><li>First<ul><li>Inside</li></ul></li><li>Second</li></ol><ul><li>A bullet</li></ul>' +
  '<p hidden>Not shown</p><p>Press <button type="button">Go</button> now.</p>' +
  '<table><caption>Units</caption><thead><tr><th scope="col">Course</th><th scope="col">Units</th></tr></thead><tbody><tr><td>ENGL 1A</td><td>4</td></tr></tbody></table>' +
  '<figure><img src="data:image/png;base64,' + PNG + '" alt="A counselor at a desk"><figcaption>The counseling office</figcaption></figure>' +
  '<img src="deco.png" alt=""><script src="quiz.js"></script></main></body></html>';
const BASE = "https://cpl-initiative.github.io/cpl-project-tracker/library/module-3-3/";

(async () => {
  const dom = new JSDOM("");
  const doc = new dom.window.DOMParser().parseFromString(PAGE, "text/html");
  const bl = X.blocks(doc, BASE);
  const text = (b) => (b.runs || []).map((r) => (r.br ? "\n" : r.text)).join("");
  const kinds = bl.map((b) => b.type + (b.level || "") + ":" + (b.runs ? text(b) : b.type === "img" ? b.alt : b.rows.length));
  check("A: the headings, paragraphs, list items, table and picture come in the page's order",
    kinds.join(" | ") === ["h1:Module 3.3 & Counseling", "p:Faculty review each request.", "p:12\ncolleges", "h2:Steps", "p:First", "p:Inside", "p:Second", "p:A bullet",
      "p:Press now.", "p:Units", "table:2", "img:A counselor at a desk", "p:The counseling office"].join(" | "), kinds.join(" | "));
  const li = bl.filter((b) => b.list);
  check("A: a list item carries its list: numbered or bulleted, and how deep",
    li.length === 4 && li[0].list.ordered && li[0].list.level === 0 && !li[1].list.ordered && li[1].list.level === 1 && li[2].list.ordered && li[2].list.instance === li[0].list.instance && !li[3].list.ordered,
    JSON.stringify(li.map((b) => b.list)));
  const p1 = bl[1];
  check("A: bold stays bold and a link's address is resolved from the page's folder",
    p1.runs.some((r) => r.bold && r.text === "review") && p1.runs.some((r) => r.link === BASE + "guide.html" && r.text === "request"), JSON.stringify(p1.runs));
  const t = bl.filter((b) => b.type === "table")[0];
  check("A: the table's first row is its header row", t && t.rows[0].header && !t.rows[1].header && t.rows[0].cells.every((c) => c.header) && text(t.rows[1].cells[0].blocks[0]) === "ENGL 1A");
  check("A: the contents nav, scripts, a button, a hidden paragraph and a picture with an empty description are left out",
    !/Contents|var a|Not shown|Go|deco/.test(JSON.stringify(bl)), JSON.stringify(bl).slice(0, 300));
  check("B: a figure and its label side by side take a line break; running prose does not",
    text(bl[2]) === "12\ncolleges" && text(p1) === "Faculty review each request.");

  const out = await X.toDocx(PAGE, { base: BASE, buffer: true, date: new Date(2026, 11, 15), env: { docx, DOMParser: dom.window.DOMParser, fetch: async () => ({ ok: false }) } });
  const zip = await JSZip.loadAsync(out.blob);
  const xml = await zip.file("word/document.xml").async("string");
  const rels = await zip.file("word/_rels/document.xml.rels").async("string");
  check("C: ⭐ the Word file is a zip with a document part", !!xml && /<w:body>/.test(xml));
  check("C: ⭐ headings carry Word's heading styles", /<w:pStyle w:val="Heading1"\/>/.test(xml) && /<w:pStyle w:val="Heading2"\/>/.test(xml), xml.slice(0, 400));
  check("C: ⭐ list items are list paragraphs", (xml.match(/<w:numPr>/g) || []).length === 4, String((xml.match(/<w:numPr>/g) || []).length));
  check("C: ⭐ the table marks its header row", /<w:tbl>/.test(xml) && /<w:tblHeader\/>/.test(xml));
  check("C: ⭐ the link is a hyperlink to the page's own address", /<w:hyperlink /.test(xml) && rels.indexOf(BASE + "guide.html") >= 0);
  check("C: ⭐ the picture is in the file with its description", out.pictures === 1 && /descr="A counselor at a desk"/.test(xml) && Object.keys(zip.files).some((f) => /^word\/media\/.+\.png$/.test(f)),
    Object.keys(zip.files).join(","));
  check("C: no script or style text reaches the file", !/var a=1|color:red/.test(xml));
  const lost = await X.toDocx('<main><h1>T</h1><img src="gone.png" alt="A chart of units"></main>', { base: BASE, buffer: true, env: { docx, DOMParser: dom.window.DOMParser, fetch: async () => ({ ok: false }) } });
  const lostXml = await (await JSZip.loadAsync(lost.blob)).file("word/document.xml").async("string");
  check("C: a picture that cannot be read leaves its description in its place", lost.picturesLeftOut === 1 && /\[Picture: A chart of units\]/.test(lostXml));

  // The Library's own pages keep their pictures as WebP, which Word cannot hold (found on the live training guide, S819).
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x10, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20, 0, 0, 0, 0, 0, 0, 0, 0]);
  const conv = await X.toDocx('<main><h1>T</h1><img src="img/1.webp" alt="The MAP main menu" width="1046" height="1620"></main>', { base: BASE, buffer: true,
    env: { docx, DOMParser: dom.window.DOMParser, fetch: async (u) => ({ ok: u === BASE + "img/1.webp", arrayBuffer: async () => webp.buffer }), toPng: async () => new Uint8Array(Buffer.from(PNG, "base64")) } });
  const convZip = await JSZip.loadAsync(conv.blob), convXml = await convZip.file("word/document.xml").async("string");
  check("C: ⭐ a WebP picture is redrawn as a PNG and reaches the file with its description, scaled to the page",
    conv.pictures === 1 && conv.picturesLeftOut === 0 && /descr="The MAP main menu"/.test(convXml) && Object.keys(convZip.files).some((f) => /^word\/media\/.+\.png$/.test(f)) && /cy="7620000"/.test(convXml),
    JSON.stringify([conv.pictures, conv.picturesLeftOut]) + " " + (convXml.match(/<wp:extent[^>]*>/) || [""])[0]);

  check("D: the file is named YYYYMMDD_Title.docx", out.name === "20261215_Module_3_3_and_Counseling.docx", out.name);
  check("D: a title's accents and marks never reach the name", X.fileName("Résumé: ELL/IET — “Version 5”", "pdf", new Date(2026, 0, 5)) === "20260105_Resume_ELL_IET_Version_5.pdf",
    X.fileName("Résumé: ELL/IET — “Version 5”", "pdf", new Date(2026, 0, 5)));

  const pr = X.printable(PAGE, { base: BASE, name: "20261215_Module_3_3.pdf" });
  check("E: ⭐ the page handed to the print window carries no script", !/<script/i.test(pr), pr.slice(0, 200));
  check("E: a refresh that would send the print frame elsewhere is dropped", !/refresh/i.test(X.printable('<head><meta http-equiv="refresh" content="0;url=https://example.org/"></head><p>x</p>', {})));
  check("E: the print page resolves from the page's folder and offers the file's name as its title",
    pr.indexOf('<base href="' + BASE + '">') >= 0 && /<title>20261215_Module_3_3<\/title>/.test(pr) && !/<title>Module 3\.3<\/title>/.test(pr));
  const src = fs.readFileSync("library_export.js", "utf8");
  check("E: ⭐ the frame that prints allows no script", /setAttribute\("sandbox", "allow-same-origin allow-modals"\)/.test(src) && !/allow-scripts/.test(src));

  const m = X.measure(new Uint8Array(Buffer.from(PNG, "base64")));
  check("F: a PNG's size is read from its bytes", m && m.type === "png" && m.width === 2 && m.height === 1, JSON.stringify(m));
  check("F: bytes that are no picture give no size", X.measure(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])) === null);

  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + String(why).slice(0, 700))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " passed");
  if (bad) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
