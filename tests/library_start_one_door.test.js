// The Library's Start form, one door (Sam, 2026-12-12, with a screenshot):
//
// "the library is not working when I try to create a visual based on an uploaded doc. it requres me on Start to pick a
// college but it's not for 1 college; it's for the system so I picked CCCCO and then get this error. Also it resets to
// default remediate instead of my selection when retry. i wanted to eliminate the the stand alone remediate choice and
// have all materials remediated as a part of the procedure. if user wants to keep the current format and just
// remediate, they should be able to pick keep original file type when selecting the type of material they are
// creating." And: "the doc titles in both places it asks for it should be preloaded based on the doc name as uploaded".
//
// Guards the failure modes, each as Sam met it:
//   A. His exact form (a .docx as background, instructions, Made for College, For "Chancellor's Office", no working
//      title) never takes the college pair path and never shows the MAP-list error; it reads as Made for Chancellor's
//      Office, and what stops Start shows beside Start.
//   B. A college visual with no document and a MAP college name still makes the CPL Opportunity pair.
//   C. No "Remediate this file" purpose; a failed Start and a retry of the same file keep the purpose picked.
//   D. Kind offers "Keep the original file type", and with a remediable file it reaches the remediate path.
//   E. Both titles (Working title, Documents to work from > Document title) are filled from the file's name; a typed
//      title survives a repaint and a second file.
//
// Run: node tests/library_start_one_door.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const FILE = "Module 3.1 - Leads and Coordinators.docx";
const STEM = "Module 3.1 - Leads and Coordinators";

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)); } });
}
const ROWS = [
  { id: "p1", slug: "ell-iet-cpl-starting-points", title: "ELL IET CPL Starting Points", kind: "visual", status: "approved",
    seen_by: "public", home: "web", url: "https://example.org/library/ell/", version: "5", made_on: "2026-11-05", versions: [] },
];
const COLLEGES = [{ college_name: "Norco College", district: "Riverside CCD" }, { college_name: "Bakersfield College", district: "Kern CCD" }];
function loadModule() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root">Loading</div></body></html>',
    { url: "https://example.org/#library/cards", runScripts: "dangerously" });
  const w = dom.window, writes = [];
  const data = JSON.parse(JSON.stringify(ROWS));
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    if (/my-cpl-story\/index\.html/.test(url)) return response(404, null);
    if (/map_colleges/.test(url)) return response(200, COLLEGES);
    if (/functions\/v1\//.test(url)) { writes.push({ url: url, method: init.method || "POST", body: JSON.parse(init.body || "{}") }); return response(200, {}); }
    if (init.method && init.method !== "GET") {
      const body = JSON.parse(init.body || "{}");
      writes.push({ url: url, method: init.method, body: body });
      return response(201, [Object.assign({ id: "new" + writes.length }, body)]);
    }
    return response(200, data);
  };
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.JSZip = require("../jszip.min.js");
  w.CPL_REMEDIATE = require("../library_remediate.js");
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w: w, doc: w.document, writes: writes, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}
const tick = () => new Promise((r) => setTimeout(r, 10));
async function until(f, n) { for (let i = 0; i < (n || 200); i++) { if (f()) return true; await tick(); } return !!f(); }
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }
function change(m, id, value) { const n = m.doc.getElementById(id); n.value = value; n.dispatchEvent(new m.w.Event("change", { bubbles: true })); }
function drop(m, file) {
  const ev = new m.w.Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "dataTransfer", { value: { files: [file] } });
  m.doc.getElementById("lib-drop").dispatchEvent(ev);
}
async function docx() {
  const JSZip = require("../jszip.min.js"), z = new JSZip();
  z.file("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
    "<w:p><w:r><w:t>Module 3.1. Leads and coordinators run CPL at each college.</w:t></w:r></w:p></w:body></w:document>");
  const bytes = await z.generateAsync({ type: "uint8array" });
  return { name: FILE, arrayBuffer: () => Promise.resolve(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)) };
}
const posts = (m) => m.writes.filter((x) => x.method === "POST" && /\/rest\/v1\/cpl_library$/.test(x.url));
const panelMsg = (m) => { const n = m.doc.getElementById("lc-msg"); return n ? n.textContent : ""; };
const pairPost = (m) => posts(m).some((x) => /^cpl-opportunity-/.test(x.body.slug || ""));
// Sam's form: Made for College, For typed as the Chancellor's Office.
async function samsForm(m, title) {
  drop(m, await docx()); await tick();
  m.doc.getElementById("lc-instr").value = "convert this to a view and format it according to our latest schema--with our hero heading with cpl stories";
  change(m, "ls-forkind", "college"); await until(() => m.doc.getElementById("ls-forname"));
  await until(() => (m.M._state.names || []).length);
  m.doc.getElementById("ls-forname").value = "Chancellor's Office";
  m.doc.getElementById("ls-title").value = title;
  click(m.w, m.doc.getElementById("lib-go"));
}

(async function () {
  // ── A. Sam's exact form ──
  {
    const m = loadModule(); await m.M.activate(); await tick();
    await samsForm(m, "");
    await until(() => panelMsg(m) || posts(m).length, 100);
    check("A ⭐ Sam's form (a .docx as background, College / Chancellor's Office, no title) never takes the pair path",
      !pairPost(m) && posts(m).length === 0, JSON.stringify(posts(m).map((x) => x.body.slug)));
    check("A ⭐ and never shows the MAP-list error", !/Pick the college from MAP's list/.test(m.root.textContent), panelMsg(m));
    check("A it asks for the working title, beside Start (in the Start form's own line)",
      panelMsg(m) === "Add a working title." && !!m.doc.querySelector(".lib-panelfoot #lc-msg") &&
      !Array.prototype.some.call(m.root.querySelectorAll(".lib-msg"), (n) => n.id !== "lc-msg" && /Add a working title/.test(n.textContent)));
    check("A For typed as the Chancellor's Office under College reads as Made for Chancellor's Office", m.doc.getElementById("ls-forkind").value === "co");
    m.doc.getElementById("ls-title").value = "Leads and coordinators";
    click(m.w, m.doc.getElementById("lib-go"));
    await until(() => posts(m).length);
    const b = (posts(m)[0] || { body: {} }).body;
    check("A with a title it saves one piece, Made for Chancellor's Office, the module's words as its document",
      posts(m).length === 1 && b.status === "requested" && b.kind === "visual" && b.for_kind === "co" && !pairPost(m) &&
      (b.sources || []).length === 1 && b.sources[0].title === STEM && /Leads and coordinators run CPL/.test(b.sources[0].text || ""), JSON.stringify(b).slice(0, 400));
  }
  // ── A2. Sam's form as he left it, the title now filled from the file ──
  {
    const m = loadModule(); await m.M.activate(); await tick();
    drop(m, await docx()); await tick();
    check("A2 the working title is filled from the file's name", m.doc.getElementById("ls-title").value === STEM, m.doc.getElementById("ls-title").value);
    m.doc.getElementById("lc-instr").value = "convert this to a view";
    change(m, "ls-forkind", "college"); await until(() => (m.M._state.names || []).length);
    m.doc.getElementById("ls-forname").value = "CCCCO";
    click(m.w, m.doc.getElementById("lib-go"));
    await until(() => posts(m).length);
    const b = (posts(m)[0] || { body: {} }).body;
    check("A2 ⭐ Start as Sam pressed it saves the piece under the file's name, for the system", b.title === STEM && b.for_kind === "co" && !pairPost(m), JSON.stringify(b).slice(0, 300));
  }
  // ── A3. A document to work from keeps even a real college's visual off the pair ──
  {
    const m = loadModule(); await m.M.activate(); await tick();
    drop(m, await docx()); await tick();
    m.doc.getElementById("lc-instr").value = "A visual for Norco from this module";
    change(m, "ls-forkind", "college"); await until(() => (m.M._state.names || []).length);
    m.doc.getElementById("ls-forname").value = "Norco College";
    m.doc.getElementById("ls-title").value = "";
    click(m.w, m.doc.getElementById("lib-go"));
    await until(() => panelMsg(m) || posts(m).length, 100);
    check("A3 ⭐ a college visual with a document to work from is a piece of its own: no pair, it asks for its title",
      !pairPost(m) && posts(m).length === 0 && panelMsg(m) === "Add a working title.", panelMsg(m));
  }
  // ── B. The pair still comes for a college visual from no document ──
  {
    const m = loadModule(); await m.M.activate(); await tick();
    m.doc.getElementById("lc-instr").value = "A visual";
    change(m, "ls-forkind", "college"); await until(() => (m.M._state.names || []).length);
    m.doc.getElementById("ls-forname").value = "Norco College";
    click(m.w, m.doc.getElementById("lib-go"));
    await until(() => posts(m).length >= 2);
    check("B ⭐ a college visual with no document and a MAP college name still makes the pair",
      posts(m).length === 2 && pairPost(m) && /CPL Opportunity page and its workbook/.test(m.root.textContent), JSON.stringify(posts(m).map((x) => x.body.slug)));
  }
  // ── C. No Remediate purpose; the purpose picked survives a failed Start and a retry ──
  {
    const m = loadModule(); await m.M.activate(); await tick();
    const f = await docx();
    drop(m, f); await tick();
    check("C ⭐ no Remediate this file purpose; a document is background for something new by default",
      !m.doc.getElementById("lc-use-remediate") && !/Remediate this file/.test(m.root.textContent) && m.doc.getElementById("lc-use-background").checked &&
      !!m.doc.getElementById("lc-use-asis"));
    m.doc.getElementById("ls-by").value = "";
    m.doc.getElementById("lc-instr").value = "A visual";
    click(m.w, m.doc.getElementById("lib-go"));
    await until(() => panelMsg(m));
    check("C after a failed Start the purpose stays the one picked", /Add your name/.test(panelMsg(m)) && m.doc.getElementById("lc-use-background").checked && m.M._state.use === "background");
    const asis = m.doc.getElementById("lc-use-asis"); asis.checked = true; asis.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    drop(m, f); await tick();
    check("C ⭐ the same file dropped again (a retry) keeps the purpose picked", m.doc.getElementById("lc-use-asis").checked && m.M._state.use === "asis");
    drop(m, { name: "Another.docx", arrayBuffer: f.arrayBuffer }); await tick();
    check("C a different file starts at the default again", m.doc.getElementById("lc-use-background").checked);
  }
  // ── D. Keep the original file type remediates the file ──
  {
    const m = loadModule(); await m.M.activate(); await tick();
    drop(m, await docx()); await tick();
    const k = m.doc.getElementById("ls-kind");
    check("D ⭐ Kind offers Keep the original file type", !!k && /^Keep the original file type$/.test((k.querySelector('option[value="keep"]') || {}).textContent || ""));
    k.value = "keep";
    click(m.w, m.doc.getElementById("lib-go"));
    await until(() => m.doc.querySelector(".lib-rem [data-remgo]"), 300);
    check("D ⭐ with a remediable file it reaches the remediate path (the report, its download), and saves no new request",
      !!m.doc.querySelector(".lib-rem") && !!m.doc.querySelector(".lib-rem [data-remgo]") && !posts(m).some((x) => x.body.status === "requested"),
      (m.doc.querySelector(".lib-rem") || m.root).textContent.slice(0, 200));
    const m2 = loadModule(); await m2.M.activate(); await tick();
    check("D with no file Kind does not offer it", !m2.doc.querySelector('#ls-kind option[value="keep"]'));
  }
  // ── E. Both titles come from the file's name ──
  {
    const m = loadModule(); await m.M.activate(); await tick();
    drop(m, await docx()); await tick();
    const t = () => m.doc.getElementById("ls-title").value, st = () => m.doc.getElementById("ls-stitle").value;
    check("E ⭐ after a pick, Working title and Document title hold the name, the extension off", t() === STEM && st() === STEM, t() + " | " + st());
    m.doc.getElementById("ls-title").value = "Leads and coordinators, the view";
    m.M.render();
    check("E ⭐ an edited title survives a repaint", t() === "Leads and coordinators, the view", t());
    drop(m, { name: "Other_Guide.pdf", arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) }); await tick();
    check("E a second file never writes over a typed title, and refills the one the first file filled", t() === "Leads and coordinators, the view" && st() === "Other Guide", t() + " | " + st());
    click(m.w, m.doc.querySelector("[data-unpick]")); await tick();
    check("E Clear takes the filled document title with the file, and keeps the typed title", st() === "" && t() === "Leads and coordinators, the view", t() + " | " + st());
  }

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "  [" + r[2] + "]")));
  console.log("library_start_one_door.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.log("FAIL driver threw: " + (e && e.stack || e)); process.exit(1); });
