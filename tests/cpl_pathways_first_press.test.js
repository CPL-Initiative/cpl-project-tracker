// The first press on a program always counts (S880, the CPL Pathways run, Sam, 2026-12-27: "making sure all the
// different working parts are working"). A walk of the live page found that at Cerritos a program's first press could
// do nothing: the college's records arrived between the press and its release, the List was cleared and drawn again,
// and the browser had no button left to click. The failure modes pinned here:
//   (a) records that arrive during a press never remove the pressed button;
//   (b) once the finger lifts, the List is drawn again with what arrived;
//   (c) records that arrive with no press in progress are drawn at once;
//   (d) the adoption file repaints the cards and the credentials, never a row of the List.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (f) => fs.readFileSync(f, "utf8");
const settle = (ms) => new Promise((r) => setTimeout(r, ms || 10));

function boot() {
  const dom = new JSDOM('<body><div id="cpl-pathways-root"></div></body>', { runScripts: "outside-only", url: "https://example.org/#cpl-pathways" });
  const w = dom.window, waiting = [];
  w.fetch = (url) => new Promise((ok) => waiting.push({ url: String(url), ok }));
  ["cpl_pathways_data.js", "cpl_pathways_roep_data.js", "cpl_baccalaureates_data.js", "commons_list.js", "cpl_pathways.js"].forEach((f) => { if (fs.existsSync(f)) w.eval(read(f)); });
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_PATHWAYS_TAB.activate();
  const answer = async (test, body) => { for (let n = 0; n < 6; n++) { const hit = waiting.filter((x) => test(x.url)); hit.forEach((x) => { waiting.splice(waiting.indexOf(x), 1); x.ok({ ok: true, status: 200, headers: { get: () => null }, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))), text: () => Promise.resolve(JSON.stringify(body)) }); }); await settle(); } };
  return { w, d: w.document, waiting, answer };
}
const choose = (w) => { const c = [...w.document.querySelectorAll("#cpl-pathways-root select")].find((x) => [...x.options].some((o) => o.value === "Cerritos College")); if (c) { c.value = "Cerritos College"; c.dispatchEvent(new w.Event("change", { bubbles: true })); } };
const pointer = (w, el, kind) => el.dispatchEvent(new w.Event(kind, { bubbles: true, cancelable: true }));

(async () => {
  const { w, d, waiting, answer } = boot();
  await settle(30);
  const root = d.getElementById("cpl-pathways-root");
  choose(w); await settle(30);
  const row = () => [...root.querySelectorAll("table button, table a")].find((b) => /Ironworker/i.test(b.textContent));
  const first = row();
  check("the college's List draws its mapped pathway before any record arrives", first, root.textContent.slice(0, 200));
  const mine = (u) => /program_requirement_records|active|course_outcomes|coci_/.test(u), adopt = (u) => /adopt/.test(u);
  const readsBefore = waiting.filter((x) => mine(x.url)).length;
  check("the college's records are being read", readsBefore > 0, waiting.map((x) => x.url.slice(0, 90)).join(" | "));
  if (first) {
    await answer(adopt, {});
    check("(d) the adoption file leaves the List's rows as drawn", first.isConnected);
    const target = row();
    pointer(w, target, "pointerdown");
    await answer(mine, []);
    check("(a) records that arrive during a press leave the pressed button in place", target.isConnected);
    pointer(w, target, "pointerup"); pointer(w, target, "pointercancel"); await settle(30);
    check("(b) after the release the List is drawn again with what arrived", !target.isConnected && !!row());
  }
  const two = boot(); await settle(30);
  choose(two.w); await settle(30);
  const r2 = [...two.d.querySelectorAll("#cpl-pathways-root table button, #cpl-pathways-root table a")].find((b) => /Ironworker/i.test(b.textContent));
  await two.answer(mine, []); await settle(20);
  check("(c) with no press in progress the List is drawn at once", r2 && !r2.isConnected);
  results.forEach(([n, ok, why]) => console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  -> " + (why || ""))));
  const good = results.filter((x) => x[1]).length;
  console.log(good + "/" + results.length + " checks passed");
  process.exit(good === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
