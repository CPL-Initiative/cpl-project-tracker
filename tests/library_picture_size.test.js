// tests/library_picture_size.test.js — a Library picture's size on the page (S797, 2026-12-12).
//
// Sam's ask (d) on the New Exhibit Module guide: resize a picture on a draft and save it (drag or the arrow keys,
// snapping at 25, 50, 75 and 100 percent); then "build it". The size is cpl_library_pictures.shown_pct; the card's
// picture panel sets it, the draft view shows it, and scripts/library_publish.py writes it into the published page.
// Guards the failure modes: the browser and the publisher disagree on a size; the slider stops between the snaps;
// a size is saved without being changed, or 100 is stored instead of null; the figure markup changes (every
// check keyed on the one fixed figure would refuse the page); a size reaches a picture that was left out.
//
// Run: node tests/library_picture_size.test.js
const fs = require("fs");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const NEW = { id: "n1", slug: "sample-piece", title: "Sample Piece", kind: "visual", status: "requested", seen_by: "colleges",
  home: "not_filed", url: null, versions: [], created_at: "2026-12-12T10:00:00Z", sources: [],
  brief: { say: "A sample.", requested_by: "Sam", requested_on: "2026-12-12" },
  regen: { requested_at: "2026-12-12T10:00:00Z", requested_by: "Sam", publish: "show", new_piece: true, ready_at: "2026-12-12T10:01:00Z", draft_id: "11111111-1111-1111-1111-111111111111" } };
const PIC = (n, more) => Object.assign({ id: "pic" + n, n: n, mime: "image/webp", data: "QUJD".repeat(40), width: 1600, height: 900, page: n, source_title: "Deck", left_out: false, shown_pct: null }, more || {});
const FIG = (n, w, h) => '<figure class="shot"><a href="img/' + n + '.webp" target="_blank" rel="noopener"><img src="img/' + n + '.webp" alt="Screen ' + n + '" width="' + w + '" height="' + h + '" loading="lazy"></a></figure>';

function loadModule(rows, pics) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root">Loading</div></body></html>',
    { url: "https://example.org/#library/cards", runScripts: "dangerously" });
  const w = dom.window, writes = [], held = JSON.parse(JSON.stringify(pics));
  w.fetch = function (url, init) {
    init = init || {}; url = String(url);
    if (init.method && init.method !== "GET") {
      const body = JSON.parse(init.body || "{}"); writes.push({ url: url, method: init.method, body: body });
      const ph = /cpl_library_pictures\?id=eq\.([\w-]+)$/.exec(url);
      if (ph) held.forEach(function (x) { if (x.id === ph[1]) Object.assign(x, body); });
      return response(201, [body]);
    }
    if (/cpl_library_pictures/.test(url)) return response(200, held);
    if (/cpl_library_drafts/.test(url)) return response(200, []);
    return response(200, JSON.parse(JSON.stringify(rows)));
  };
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w: w, doc: w.document, writes: writes, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}
const tick = () => new Promise((r) => setTimeout(r, 10));
async function until(f, n) { for (let i = 0; i < (n || 200); i++) { if (f()) return true; await tick(); } return !!f(); }
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }
function setRange(m, el, v) { el.value = String(v); el.dispatchEvent(new m.w.Event("input", { bubbles: true })); el.dispatchEvent(new m.w.Event("change", { bubbles: true })); }

(async function () {
  // ── A. The browser and the publisher compute the same width ──
  {
    const m = loadModule([NEW], []);
    const cases = [
      { width: 1600, height: 900, shown_pct: 50 }, { width: 1600, height: 900, shown_pct: 25 }, { width: 400, height: 1200, shown_pct: 25 },
      { width: 500, height: 300, shown_pct: 75 }, { width: 1913, height: 1077, shown_pct: 75 }, { width: 640, height: 2000, shown_pct: 50 },
      { width: 1600, height: 900, shown_pct: 100 }, { width: 1600, height: 900, shown_pct: null }, { width: 1600, height: 900, shown_pct: 40 }];
    const js = cases.map((c) => m.M._shownWidth(c));
    const py = JSON.parse(execFileSync("python3", ["-c",
      "import sys,json;sys.path.insert(0,'scripts');import library_publish as L;print(json.dumps([L.shown_width(c) for c in json.load(sys.stdin)]))"],
      { input: JSON.stringify(cases) }).toString());
    check("A ⭐ library.js and library_publish.py give the same width for every case", JSON.stringify(js) === JSON.stringify(py), JSON.stringify({ js, py }));
    check("A a wide screen at 50 percent is half of its 760px cap", js[0] === 380, js[0]);
    check("A a tall crop takes its share of the 560px height cap", js[2] === 47, js[2]);
    check("A 100, null and a size that is not a snap all mean the default size", js[6] === null && js[7] === null && js[8] === null, JSON.stringify(js.slice(6)));
  }
  // ── B. The card's panel: a slider that snaps, shows the size and saves once it changes ──
  {
    const m = loadModule([NEW], [PIC(1), PIC(2, { shown_pct: 50 }), PIC(3, { left_out: true })]);
    await m.M.activate();
    await until(() => m.root.querySelector('[data-picsopen="n1"]'));
    click(m.w, m.root.querySelector('[data-picsopen="n1"]'));
    await until(() => m.root.querySelectorAll(".lib-pic img").length === 3);
    const r1 = m.root.querySelector('input[data-picsize="n1:1"]'), r2 = m.root.querySelector('input[data-picsize="n1:2"]');
    check("B ⭐ each picture in the piece has a Size on the page slider: 25 to 100 in steps of 25", !!r1 && r1.type === "range" && r1.min === "25" && r1.max === "100" && r1.step === "25" && r1.value === "100");
    check("B the slider has a label naming the picture", !!r1 && /Size on the page/.test((m.doc.querySelector('label[for="' + r1.id + '"]') || {}).textContent || "") && /Picture 1/.test(m.doc.querySelector('label[for="' + r1.id + '"]').textContent));
    check("B a picture left out has no slider", !m.root.querySelector('input[data-picsize="n1:3"]'));
    check("B ⭐ a saved size reads back, and the panel shows the picture at it", r2 && r2.value === "50" && /380px/.test(m.root.querySelector('[data-picarea="n1:2"] img').getAttribute("style") || ""),
      r2 && r2.value + " " + m.root.querySelector('[data-picarea="n1:2"] img').getAttribute("style"));
    r1.value = "60"; r1.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    check("B ⭐ a drag between the marks snaps to the nearest one, live", r1.value === "50" && /50%/.test(m.root.querySelector('[data-picsizeout="n1:1"]').textContent) && /380px/.test(m.root.querySelector('[data-picarea="n1:1"] img').style.width),
      r1.value + " " + m.root.querySelector('[data-picarea="n1:1"] img').style.width);
    check("B nothing is saved while it moves", !m.writes.length);
    r1.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    await until(() => m.writes.length);
    check("B ⭐ letting go saves the size on the picture's row", m.writes.length === 1 && /cpl_library_pictures\?id=eq\.pic1$/.test(m.writes[0].url) && m.writes[0].method === "PATCH" && m.writes[0].body.shown_pct === 50 && m.writes[0].body.changed_by === "Sam",
      JSON.stringify(m.writes));
    await until(() => /Picture 1 shows at 50%/.test(m.root.textContent));
    check("B the card says what changed", /Picture 1 shows at 50% on the page/.test(m.root.textContent));
    const r2b = m.root.querySelector('input[data-picsize="n1:2"]');
    setRange(m, r2b, 100);
    await until(() => m.writes.length === 2);
    check("B ⭐ back to 100 stores null, the default", m.writes[1] && m.writes[1].body.shown_pct === null, JSON.stringify(m.writes[1]));
    const r2c = m.root.querySelector('input[data-picsize="n1:2"]');
    setRange(m, r2c, 100); await tick(); await tick();
    check("B the same size again writes nothing", m.writes.length === 2, m.writes.length);
  }
  // ── C. The draft view shows the size; the figure markup is untouched in the stored page ──
  {
    const m = loadModule([NEW], []);
    const html = "<main>" + FIG(1, 1600, 900) + FIG(2, 1600, 900) + "</main>";
    const out = m.M._draftWithPictures(html, [PIC(1, { shown_pct: 25 }), PIC(2)]);
    check("C ⭐ a sized picture shows at its width in the draft", /<img src="data:image\/webp;base64,[^"]*" alt="Screen 1" width="1600" height="900" loading="lazy" style="width:190px;max-height:none">/.test(out), out.slice(0, 400));
    check("C a picture at the default size carries no width", /alt="Screen 2" width="1600" height="900" loading="lazy">/.test(out));
  }
  // ── D. The publisher writes the sizes into the page's style, keyed by the figure, and rebuilds them each time ──
  {
    const out = JSON.parse(execFileSync("python3", ["-c", [
      "import sys,json;sys.path.insert(0,'scripts');import library_publish as L",
      "d=json.load(sys.stdin);a=L.size_pictures(d['page'],d['pics']);b=L.size_pictures(a,d['pics2']);c=L.size_pictures(a,d['pics'])",
      "print(json.dumps({'a':a,'b':b,'c':c,'figs':len(L.FIGURE.findall(a)),'risks':L.added_risks(L.strip_figures(d['page']),L.strip_figures(a))}))"].join("\n")],
      { input: JSON.stringify({ page: "<html><head><style>.a{}</style></head><body><main id=\"main\">" + FIG(1, 1600, 900) + FIG(2, 1600, 900) + "</main></body></html>",
        pics: [PIC(1, { shown_pct: 50 }), PIC(2)], pics2: [PIC(1), PIC(2)] }) }).toString());
    check("D ⭐ one rule per sized picture, keyed by its address, inside the page's own style", /<style>\.a\{\}\/\* library picture sizes \*\/\n\.shot a\[href="img\/1\.webp"\] img\{width:380px;max-height:none\}\n\/\* end library picture sizes \*\/\n<\/style>/.test(out.a), out.a.slice(0, 300));
    check("D ⭐ the figures keep their one fixed form", out.figs === 2);
    check("D ⭐ the size block adds nothing the publish checks refuse", Array.isArray(out.risks) && out.risks.length === 0, JSON.stringify(out.risks));
    check("D a picture set back to the default loses its rule, and the block goes", !/library picture sizes/.test(out.b), out.b.slice(0, 200));
    check("D publishing again writes one block, never a second", (out.c.match(/\/\* library picture sizes \*\//g) || []).length === 1);
  }
  let failed = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "  ok   " : "  FAIL ") + n + (ok || why === undefined ? "" : "\n         " + String(why).slice(0, 600))); if (!ok) failed++; });
  console.log(`\nlibrary_picture_size.test.js: ${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
