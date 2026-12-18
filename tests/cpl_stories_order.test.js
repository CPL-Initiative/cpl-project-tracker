// My CPL Stories: the Order view (S809, 2026-12-14).
//
// Sam, 2026-12-14, in session: "on the story manager, add a place i can set the order the stories appear in the
// various views". The Team Library hero, the funding page hero and the My CPL Story slide show all read one story view,
// so one order sets all three: the manager writes display_order and scripts/stories_sync.py sorts the view by it
// (tests/stories_sync_test.py guards that half).
//
// Guards:
//   1. ⭐ Set order of appearance sits outside View as, which offers List and Cards only (UI spec v8 items 2 and 4), pressed by aria-pressed, and the address is #cpl-stories/order both ways;
//   2. ⭐ the order opens as it stands: saved places first, then the public page's own order, then the rest by name;
//      a Hidden story is not listed;
//   3. ⭐ Move up, Move down and Move to top are words that move one story, the first's Up and Top and the last's Down
//      disabled; focus stays with the story moved and the status line says its new number; nothing is written yet;
//   4. ⭐ Save the order sends a PATCH of display_order (and updated_by) alone, 1 first, only for the stories whose
//      place moved, with the team phrase, never a DELETE; the open story takes its new place;
//   5. a failed write says how many did not save and keeps Save the order;
//   6. ⭐ until the migration applies (no display_order on the rows), Save the order is disabled, says why, and no
//      save of a story sends display_order;
//   7. a move never makes a Published story a draft (display_order is bookkeeping, in META).
//
// Run: node tests/cpl_stories_order.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("cpl_stories.js", "utf8");
const base = (k, name, extra) => Object.assign({ id: "id-" + k, story_key: k, display_name: name, college: "Cabrillo College", path: "a → b", units: "6",
  headline: "Head", story: "", full_story: "", quote: "", rating: null, status: "Published", look: [], consent: "Not recorded", release: {}, frame: {}, web: {} }, extra || {});
const ROWS = [base("amy", "Amy R."), base("ben", "Ben S."), base("cal", "Cal T.", { status: "Draft" }), base("dee", "Dee U.", { status: "Hidden" })];
const PAGE = '<html><script>var S=[{"k":"ben","photo":"photos/ben.jpg"},{"k":"amy","photo":"photos/amy.jpg"}];\n</script></html>';

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: () => Promise.resolve(body), text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)) });
}
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0)); };

function load(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-stories-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, sent = [], reporters = {};
  w.localStorage.setItem("cpl_team_pass", "the-phrase");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = {
    viewAddress: (tab, fn) => { reporters[tab] = fn; },
    arrival: (tab) => { const h = w.location.hash.replace(/^#/, ""); return h.indexOf(tab + "/") === 0 ? h.slice(tab.length + 1).split("/").map(decodeURIComponent) : null; }
  };
  w.CPL_TABS = { current: () => "cpl-stories" };
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    const method = init.method || "GET";
    sent.push({ url, method, headers: init.headers || {}, body: init.body });
    if (/my-cpl-story\/index\.html/.test(url)) return response(200, PAGE);
    if (/\/storage\/v1\//.test(url)) return response(400, { error: "not_found" });
    if (method === "GET") {
      const rows = ROWS.map((r) => opts.noCol ? Object.assign({ photos: [], show_logo: false }, r)
        : Object.assign({ photos: [], show_logo: false, display_order: null }, r, (opts.places || {})[r.story_key] != null ? { display_order: opts.places[r.story_key] } : {}));
      return response(200, rows);
    }
    if (opts.failKey && url.indexOf("id-" + opts.failKey) >= 0) return response(500, { message: "down" });
    const b = JSON.parse(init.body), id = decodeURIComponent((/id=eq\.([^&]+)/.exec(url) || [])[1] || "");
    const row = ROWS.filter((r) => r.id === id)[0] || {};
    return response(200, [Object.assign({ photos: [], show_logo: false }, row, b, { updated_at: "2026-12-14T21:00:00Z" })]);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, sent, reporters, M: w.CPL_STORIES_TAB };
}
function click(m, sel) { const b = m.doc.querySelector(sel); if (b) b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); return !!b; }
const order = (m) => Array.prototype.map.call(m.doc.querySelectorAll(".cst-ordi [data-open]"), (b) => b.getAttribute("data-open"));
const writes = (m) => m.sent.filter((x) => x.method !== "GET" && /rest\/v1\/cpl_stories/.test(x.url));
const btn = (m, how, k) => m.doc.getElementById("cst-ord-" + how + "-" + k);

(async function () {
  // ── 1. the view and its address ──
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const ob = m.doc.querySelector('[data-view="order"]');
    const va = m.doc.querySelector('[aria-label="View as"]');
    check("1: ⭐ Set order of appearance sits outside View as, which offers List and Cards only", !!ob && ob.textContent === "Set order of appearance" &&
      ob.getAttribute("aria-pressed") === "false" && !!va && !va.contains(ob) && va.querySelectorAll("[data-view]").length === 2 &&
      !!va.querySelector('[data-view="list"]') && !!va.querySelector('[data-view="cards"]'));
    click(m, '[data-view="order"]'); await settle();
    check("1: pressing it shows the Order view, pressed", !!m.doc.querySelector(".cst-ord") && m.doc.querySelector('[data-view="order"]').getAttribute("aria-pressed") === "true");
    check("1: ⭐ the view reports #cpl-stories/order", m.reporters["cpl-stories"]() === "cpl-stories/order", m.reporters["cpl-stories"]());
    const a = load("#cpl-stories/order");
    await a.M.activate(); await settle();
    check("1: ⭐ #cpl-stories/order opens the Order view", !!a.doc.querySelector(".cst-ord"));
  }

  // ── 2. the order as it stands ──
  {
    const m = load("#cpl-stories/order");
    await m.M.activate(); await settle();
    check("2: ⭐ with no place saved, the public page's order first, then the rest by name; Hidden not listed",
      order(m).join() === "ben,amy,cal", order(m).join());
    check("2: each story shows its number", Array.prototype.map.call(m.doc.querySelectorAll(".cst-ordn"), (n) => n.textContent).join() === "1,2,3");
    check("2: a story not published says it is not on the pages yet", /Not on the pages until published/.test(m.doc.querySelectorAll(".cst-ordi")[2].textContent) &&
      !/Not on the pages/.test(m.doc.querySelectorAll(".cst-ordi")[0].textContent));
    check("2: it names the views it sets", /Team Library hero, the funding page hero and the My CPL Story slide show/.test(m.doc.querySelector(".cst-ord").textContent));
    const p = load("#cpl-stories/order", { places: { cal: 1, amy: 2 } });
    await p.M.activate(); await settle();
    check("2: ⭐ saved places come first, lowest first, then the page's order", order(p).join() === "cal,amy,ben", order(p).join());
  }

  // ── 3. the moves ──
  {
    const m = load("#cpl-stories/order");
    await m.M.activate(); await settle();
    check("3: the first story's Move up and Move to top are disabled, the last's Move down",
      btn(m, "up", "ben").disabled && btn(m, "top", "ben").disabled && !btn(m, "down", "ben").disabled && btn(m, "down", "cal").disabled && !btn(m, "up", "cal").disabled);
    check("3: Save the order is disabled until a move", m.doc.querySelector('[data-act="ordersave"]').disabled);
    btn(m, "down", "ben").dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); await settle();
    check("3: ⭐ Move down moves the story one place", order(m).join() === "amy,ben,cal", order(m).join());
    check("3: focus stays with the story moved", m.doc.activeElement === btn(m, "down", "ben"), m.doc.activeElement && m.doc.activeElement.id);
    check("3: the status line says its new number", /Ben S\. is number 2 of 3\. Moved; not saved yet\./.test(m.doc.getElementById("cst-ord-status").textContent),
      m.doc.getElementById("cst-ord-status").textContent);
    btn(m, "top", "cal").dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); await settle();
    check("3: ⭐ Move to top puts it first", order(m).join() === "cal,amy,ben", order(m).join());
    check("3: Move to top leaves focus on a usable move", m.doc.activeElement === btn(m, "down", "cal"), m.doc.activeElement && m.doc.activeElement.id);
    btn(m, "up", "ben").dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); await settle();
    check("3: ⭐ Move up moves it one place up", order(m).join() === "cal,ben,amy", order(m).join());
    check("3: nothing is written before Save the order", writes(m).length === 0);
    check("3: the moves are words, never arrows", !/[←-⇿▲-▿]/.test(m.doc.querySelector(".cst-ord").textContent) &&
      btn(m, "up", "ben").firstChild.nodeValue === "Move up" && /Move up Ben S\./.test(btn(m, "up", "ben").textContent));
    click(m, '[data-act="orderundo"]'); await settle();
    check("3: Undo the moves returns the order as it stands", order(m).join() === "ben,amy,cal" && m.doc.querySelector('[data-act="ordersave"]').disabled, order(m).join());
  }

  // ── 4. Save the order ──
  {
    const m = load("#cpl-stories/order", { places: { ben: 1, amy: 2, cal: 3 } });
    await m.M.activate(); await settle();
    click(m, '[data-open="amy"]'); await settle();
    click(m, '[data-view="order"]'); await settle();
    btn(m, "top", "cal").dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); await settle();
    check("4: the order to save", order(m).join() === "cal,ben,amy", order(m).join());
    click(m, '[data-act="ordersave"]'); await settle();
    const w = writes(m), bodies = w.map((x) => JSON.parse(x.body));
    check("4: ⭐ one PATCH per story whose place moved, every one of them", w.length === 3 && w.every((x) => x.method === "PATCH"), w.map((x) => x.method + " " + x.url).join(" | "));
    const placeFor = (k) => { const x = w.filter((y) => y.url.indexOf("id-" + k) >= 0)[0]; return x ? JSON.parse(x.body).display_order : null; };
    check("4: ⭐ the places are 1 first, in the order shown", placeFor("cal") === 1 && placeFor("ben") === 2 && placeFor("amy") === 3, [placeFor("cal"), placeFor("ben"), placeFor("amy")].join());
    check("4: ⭐ each body is display_order and updated_by alone", bodies.every((b) => Object.keys(b).sort().join() === "display_order,updated_by"), JSON.stringify(bodies));
    check("4: with the team phrase, never DELETE", w.every((x) => x.headers["x-team-pass"] === "the-phrase" || JSON.stringify(x.headers).indexOf("the-phrase") >= 0) &&
      !m.sent.some((x) => x.method === "DELETE"));
    check("4: it says the order is saved and when the pages take it", /Saved the order\. The public pages take it the next time the Stories sync runs \(every hour\)\./.test(m.doc.getElementById("cst-ord-status").textContent));
    check("4: Save the order is disabled again", m.doc.querySelector('[data-act="ordersave"]').disabled);
    check("4: ⭐ the open story takes its new place, so its next save does not write the old one",
      m.M._state.saved && m.M._state.saved.story_key === "amy" && m.M._state.saved.display_order === 3 && m.M._state.draft.display_order === 3);
    check("4: the list keeps the saved places", m.M._state.rows.filter((r) => r.story_key === "cal")[0].display_order === 1);
    const n = writes(m).length;
    btn(m, "down", "cal").dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); await settle();
    click(m, '[data-act="ordersave"]'); await settle();
    check("4: a second save writes only the two stories that swapped", writes(m).length - n === 2, writes(m).slice(n).map((x) => x.url).join(" | "));
  }

  // ── 5. a failed write ──
  {
    const m = load("#cpl-stories/order", { failKey: "amy" });
    await m.M.activate(); await settle();
    btn(m, "down", "ben").dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); await settle();
    click(m, '[data-act="ordersave"]'); await settle();
    check("5: a failed write says how many did not save", /1 of 3 stories did not save their place\. Save the order again\./.test(m.doc.getElementById("cst-ord-status").textContent),
      m.doc.getElementById("cst-ord-status").textContent);
    check("5: and keeps Save the order", !m.doc.querySelector('[data-act="ordersave"]').disabled);
  }

  // ── 6. before the migration applies ──
  {
    const m = load("#cpl-stories/order", { noCol: true });
    await m.M.activate(); await settle();
    btn(m, "down", "ben").dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); await settle();
    check("6: ⭐ without display_order on the rows, Save the order is disabled and says why",
      m.doc.querySelector('[data-act="ordersave"]').disabled && /needs the database update/.test(m.doc.querySelector(".cst-ord").textContent));
    click(m, '[data-act="ordersave"]'); await settle();
    check("6: and nothing is written", writes(m).length === 0);
    check("6: ⭐ a story's save does not send display_order", !("display_order" in m.M._payload(Object.assign({ display_order: 4 }, ROWS[0]))));
    const c = load("#cpl-stories", {});
    await c.M.activate(); await settle();
    check("6: once the column is there, a story's save carries its place", c.M._payload(Object.assign({}, ROWS[0], { display_order: 4 })).display_order === 4);
  }

  // ── 7. bookkeeping ──
  check("7: display_order is bookkeeping: a move never makes a Published story a draft", /var META = \[[^\]]*"display_order"\]/.test(SRC));

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + why)); if (!ok) fail++; }
  console.log("\ncpl_stories_order.test.js: " + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
