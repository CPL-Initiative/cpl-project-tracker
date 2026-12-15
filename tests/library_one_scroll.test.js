// Fewer scroll bars while a draft is open (Sam, 2026-12-15: "any ideas how to simplify all the vertical scroll bars?
// ... kristen was struggling to see where to scroll"; on the Module 3.3 mock: "looks good" and "i like seeing the whole
// draft"). The draft shows at its full length, so the page's own bar reads it; the List folds to the open piece's row;
// Your next step stays at the window's foot. The sidebar keeps its own bar. Lane: docs/reference/lanes/library.md.
//
// Guards:
//   A. ⭐ the draft's frame takes the height its page reports, the section is marked fitted, and only a message from
//      that frame's own window counts; the height has a floor and a ceiling;
//   B. ⭐ a repaint, which makes a new frame, gives it the height at once, so the page keeps its place; a few pixels'
//      difference moves nothing; a page that keeps growing stops after a set number of steps;
//   C. the preview carries the script that reports the height (exact first, growth only after), beside the
//      contents-link script, which now tells the page where a link leads;
//   D. ⭐ a contents link in the fitted draft moves the page, the heading landing under the top row; an unfitted
//      frame is left to scroll itself;
//   E. ⭐ the List folds to the open piece's row with a line that counts the pieces; Show the list brings the rows
//      back with no repaint (the open draft keeps its frame) and the choice ends with the piece;
//   F. the styles: the fold applies only where the open row is in the list, and Your next step sticks at the foot.
//
// Run: node tests/library_one_scroll.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));

const REC = "55555555-5555-4555-8555-555555555555", OTHER = "44444444-4444-4444-8444-444444444444", THIRD = "33333333-3333-4333-8333-333333333333";
const D1 = "66666666-6666-4666-8666-666666666661", D2 = "66666666-6666-4666-8666-666666666662";
const DRAFT_HTML = '<!doctype html><html lang="en"><head><title>Module 3.3</title></head><body><main>' +
  '<nav aria-label="Contents"><a href="#h-a">Steps</a></nav><section aria-labelledby="h-a"><h2 id="h-a">Steps</h2><p>Faculty review each request.</p></section></main></body></html>';

function rows() {
  return [
    // Module 3.3 with its second draft ready to review.
    { id: REC, slug: "module-3-3", title: "Module 3.3 - Counseling Faculty", kind: "visual", status: "draft", url: null, home: "not_filed",
      public_listed: false, public_allowed: true, seen_by: "colleges", sources: [], versions: [], added_by: "Sam", brief: { say: "A training module." },
      created_at: "2026-12-14T23:00:00Z", updated_at: "2026-12-15T20:10:00Z",
      regen: { requested_at: "2026-12-15T11:20:00Z", requested_by: "Sam", publish: "show", new_piece: true, draft_id: D2, ready_at: "2026-12-15T11:27:00Z",
        earlier: [{ draft_id: D1, ready_at: "2026-12-14T23:44:00Z", requested_by: "Sam", note: null, documents: [] }] } },
    { id: OTHER, slug: "adult-ed", title: "Adult Education Starting Points", kind: "visual", status: "approved",
      url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adult-ed/", home: "web", public_listed: false, version: 1,
      seen_by: "team", sources: [], versions: [], created_at: "2026-12-05T16:00:00Z", updated_at: "2026-12-05T16:00:00Z" },
    { id: THIRD, slug: "fact-sheet", title: "CPL Fact Sheet", kind: "document", status: "approved",
      url: "https://cpl-initiative.github.io/cpl-project-tracker/library/fact-sheet/", home: "web", public_listed: true, version: 1,
      seen_by: "public", sources: [], versions: [], created_at: "2026-11-01T16:00:00Z", updated_at: "2026-11-01T16:00:00Z" }
  ];
}

function load() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/#library/list", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, scrolled = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.scrollTo = function (x, y) { scrolled.push(y); };
  w.scrollBy = function () {};
  w.CPL_SESSION = { viewAddress: function () {} };
  w.CPL_TABS = { current: function () { return "library"; } };
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true });
  const data = rows();
  w.fetch = function (url, init) {
    url = String(url);
    if (init && init.method && init.method !== "GET") return response(200, [{}]);
    if (/cpl_library_drafts/.test(url)) return response(200, [D1, D2].map((id) => ({ id, html: DRAFT_HTML, slug: "module-3-3", library_id: REC, summary: "", request: {} }))
      .filter((d) => url.indexOf(d.id) >= 0 || !/id=eq\./.test(url)));
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|map_colleges|\/rpc\//.test(url)) return response(200, []);
    return response(200, data);
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, scrolled, M: w.CPL_LIBRARY };
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }
function post(w, data, source) { w.dispatchEvent(new w.MessageEvent("message", { data, origin: "null", source })); }
const words = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");

function report() {
  let bad = 0;
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why == null ? "" : "  — " + String(why).slice(0, 400))); });
  console.log("library_one_scroll.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}

(async () => {
  const env = load(), w = env.w, doc = env.doc;
  await env.M.activate(); await settle();
  await env.M._openDraft(D2, REC); for (let i = 0; i < 4; i++) await settle();
  const root = doc.getElementById("library-root");
  let f = doc.getElementById("lib-draftframe"), sec = doc.getElementById("lib-draftsec");
  check("the draft is open under the List, in its frame", !!f && !!sec && !!doc.querySelector("#lib-list tbody tr"));
  if (!f || !sec) return report();

  // ── A. the frame takes the height its page reports ──────────────────────
  check("A: before its page answers, the frame keeps the stylesheet's height and the section is not marked", !f.style.height && !sec.classList.contains("lib-fitted"));
  post(w, { type: "cpl-draft-fit", h: 30316 }, w);
  check("A: ⭐ a message from another window sets nothing", !f.style.height && !f.classList.contains("lib-fit"));
  post(w, { type: "something-else", h: 30316 }, f.contentWindow);
  post(w, { type: "cpl-draft-fit", h: "30316" }, f.contentWindow);
  post(w, { type: "cpl-draft-fit", h: NaN }, f.contentWindow);
  check("A: another message type, or a height that is no number, sets nothing", !f.style.height);
  post(w, { type: "cpl-draft-fit", h: 30316 }, f.contentWindow);
  check("A: ⭐ the frame's own page sets its height, the draft at full length", f.style.height === "30317px" && f.classList.contains("lib-fit"), f.style.height);
  check("A: ⭐ and the section is marked fitted, which is what makes Your next step stick", sec.classList.contains("lib-fitted"));
  post(w, { type: "cpl-draft-fit", h: 40 }, f.contentWindow);
  check("A: a short page keeps the floor", f.style.height === "320px", f.style.height);
  post(w, { type: "cpl-draft-fit", h: 9e9 }, f.contentWindow);
  check("A: a runaway height stops at the ceiling", f.style.height === "200000px", f.style.height);
  post(w, { type: "cpl-draft-fit", h: 30316 }, f.contentWindow);

  // ── D. a contents link moves the page ───────────────────────────────────
  f.getBoundingClientRect = function () { return { top: 500, bottom: 30817, left: 0, right: 800, width: 800, height: 30317 }; };
  Object.defineProperty(w, "pageYOffset", { value: 1000, configurable: true });
  const head = sec.querySelector(".lib-stickytop");
  Object.defineProperty(head, "offsetHeight", { value: 52, configurable: true });
  env.scrolled.length = 0;
  post(w, { type: "cpl-draft-fit", goto: 12000 }, f.contentWindow);
  check("D: ⭐ a contents link moves the page to the heading, under the draft's top row", env.scrolled.length === 1 && env.scrolled[0] === 500 + 1000 + 12000 - 52 - 8, env.scrolled.join(","));
  check("D: and it changes no height", f.style.height === "30317px");
  post(w, { type: "cpl-draft-fit", goto: 12000 }, w);
  check("D: a link message from another window moves nothing", env.scrolled.length === 1);

  // ── E. the List folds to the open piece ─────────────────────────────────
  const line = doc.getElementById("lib-listline"), btn = doc.getElementById("lib-listfold");
  const cur = doc.querySelectorAll("#lib-list tr.lib-rowcur");
  check("E: the open piece's row is marked in the List", cur.length === 1 && /Module 3\.3/.test(cur[0].textContent));
  check("E: ⭐ the List is folded to it", root.classList.contains("lib-hasbar") && root.classList.contains("lib-listfold"));
  check("E: ⭐ a line says so and counts the pieces", !!line && !line.hidden && /^Showing the open piece\. Show the list \(3 pieces\)$/.test(words(line)), words(line));
  check("E: the control is an underlined word that says whether the List is open", !!btn && btn.tagName === "BUTTON" && btn.classList.contains("lib-word") &&
    btn.getAttribute("aria-expanded") === "false" && btn.getAttribute("aria-controls") === "lib-list");
  check("E: the line sits between the List and the draft", !!line && !!(doc.getElementById("lib-list").compareDocumentPosition(line) & 4) && !!(line.compareDocumentPosition(sec) & 4));
  if (btn) click(w, btn);
  check("E: ⭐ Show the list unfolds it", !root.classList.contains("lib-listfold") && /^Showing the list\. Show only the open piece$/.test(words(doc.getElementById("lib-listline"))), words(doc.getElementById("lib-listline")));
  check("E: ⭐ with no repaint: the open draft keeps its frame and its height", doc.getElementById("lib-draftframe") === f && f.style.height === "30317px");
  check("E: the control now reads open", doc.getElementById("lib-listfold").getAttribute("aria-expanded") === "true");
  click(w, doc.getElementById("lib-listfold"));
  check("E: Show only the open piece folds it again", root.classList.contains("lib-listfold") && doc.getElementById("lib-draftframe") === f);
  click(w, doc.getElementById("lib-listfold"));

  // ── B. a repaint keeps the height ───────────────────────────────────────
  // Revise opens its box in the sidebar, which repaints the Library.
  const rev = doc.querySelector("#lib-bar [data-revise]");
  check("B: the sidebar offers Revise", !!rev);
  if (rev) click(w, rev);
  await settle();
  const f2 = doc.getElementById("lib-draftframe"), sec2 = doc.getElementById("lib-draftsec");
  check("B: a repaint makes a new frame", !!f2 && f2 !== f);
  check("B: ⭐ which has the draft's height at once, so the page keeps its place", !!f2 && f2.style.height === "30317px" && f2.classList.contains("lib-fit") && sec2.classList.contains("lib-fitted"), f2 && f2.style.height);
  check("B: the List stays as the person left it, shown", !root.classList.contains("lib-listfold") && /Showing the list\./.test(words(doc.getElementById("lib-listline"))));
  post(w, { type: "cpl-draft-fit", h: 30300 }, f2.contentWindow);
  check("B: a few pixels' difference after a repaint moves nothing", f2.style.height === "30317px", f2.style.height);
  post(w, { type: "cpl-draft-fit", h: 30316 }, f.contentWindow);
  post(w, { type: "cpl-draft-fit", h: 500 }, f.contentWindow);
  check("B: the old frame's window no longer counts", f2.style.height === "30317px");
  post(w, { type: "cpl-draft-fit", h: 24000 }, f2.contentWindow);
  check("B: a wider frame's shorter page shrinks it", f2.style.height === "24001px", f2.style.height);
  for (let i = 0; i < 80; i++) post(w, { type: "cpl-draft-fit", h: 25000 + i * 100 }, f2.contentWindow);
  const stopped = parseInt(f2.style.height, 10);
  check("B: ⭐ a page that keeps growing with its window stops after a set number of steps", stopped > 25000 && stopped < 25000 + 79 * 100, f2.style.height);

  // ── C. the preview's scripts ────────────────────────────────────────────
  const srcdoc = f2.srcdoc || "";
  check("C: the preview carries the height script and the contents-link script, before </body>", /<script data-cpl-anchors>[\s\S]*<script data-cpl-fit>[\s\S]*<\/body>/.test(srcdoc));
  const fit = (/<script data-cpl-fit>([\s\S]*?)<\/script>/.exec(srcdoc) || [])[1] || "";
  check("C: the height script parses", (() => { try { new Function(fit); return true; } catch (e) { return false; } })());
  check("C: it answers the page that holds it, and only that page's ask", /P=window\.parent/.test(fit) && /e\.source===P&&d&&d\.type==="cpl-draft-measure"/.test(fit) && /type:"cpl-draft-fit",h:/.test(fit));
  check("C: ⭐ after its first answer it reports growth only, so no loop of shrink and grow", /if\(!first&&base<=last\)return;/.test(fit) && /say\(true\)/.test(fit) && /say\(false\)/.test(fit));
  const anchors = (/<script data-cpl-anchors>([\s\S]*?)<\/script>/.exec(srcdoc) || [])[1] || "";
  check("C: the contents-link script parses and tells the page where a link leads", (() => { try { new Function(anchors); return true; } catch (e) { return false; } })() &&
    /type:"cpl-draft-fit",goto:y/.test(anchors) && /t\.scrollIntoView\(\);go\(/.test(anchors) && /window\.scrollTo\(0,0\);go\(0\)/.test(anchors));
  check("C: the frame keeps its sandbox, with no same-origin access", f2.getAttribute("sandbox") === "allow-scripts allow-popups allow-popups-to-escape-sandbox");

  // ── D (again). an unfitted frame scrolls itself ─────────────────────────
  f2.classList.remove("lib-fit");
  env.scrolled.length = 0;
  post(w, { type: "cpl-draft-fit", goto: 400 }, f2.contentWindow);
  check("D: a frame that was never fitted is left to scroll itself", env.scrolled.length === 0);

  // ── E (again). the choice ends with the piece ───────────────────────────
  const close = doc.querySelector("#lib-draftsec .lib-closebtn");
  if (close) click(w, close);
  await settle();
  check("E: closing the draft unfolds the List and removes the line", !doc.getElementById("lib-draftsec") && !root.classList.contains("lib-listfold") && !doc.getElementById("lib-listline"));
  await env.M._openDraft(D2, REC); for (let i = 0; i < 4; i++) await settle();
  check("E: the same piece opened again keeps the choice for the visit", !root.classList.contains("lib-listfold") && /Showing the list\./.test(words(doc.getElementById("lib-listline"))));
  check("E: and its frame has the height it was fitted to", /px$/.test(doc.getElementById("lib-draftframe").style.height));

  // ── F. the styles ───────────────────────────────────────────────────────
  const css = Array.prototype.map.call(doc.querySelectorAll("style"), (s) => s.textContent).join("\n");
  check("F: ⭐ the fold hides other rows only where the open row is in the List", /\.lib-hasbar\.lib-listfold \.libl-wrap:has\(tr\.lib-rowcur\) tbody tr:not\(\.lib-rowcur\)\{display:none;\}/.test(css));
  check("F: the folded List has no window of its own", /\.lib-hasbar\.lib-listfold \.libl-wrap:has\(tr\.lib-rowcur\)[^{]*\{max-height:none!important;overflow-y:visible;\}/.test(css));
  check("F: ⭐ Your next step sticks at the window's foot once the draft is fitted, on a window with room for it",
    /@media \(min-width:900px\) and \(min-height:640px\)\{[^@]*\.lib-draftsec\.lib-fitted > \.lib-dnext\{position:sticky;bottom:0;/.test(css));
  check("F: its background and rule are tokens, never a raw color", /\.lib-fitted > \.lib-dnext\{[^}]*background:var\(--lib-head-bg\);border-top:1px solid var\(--border-strong\);\}/.test(css));
  report();
})().catch((e) => { console.error(e); process.exit(1); });
