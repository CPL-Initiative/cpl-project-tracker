// The Team Library's open piece (Sam, 2026-12-13, on the Team Library mock; rows
// r-library-details-form-labels-tags-sam-2026-12-13 and siblings; lane docs/reference/lanes/library.md).
//
// Guards:
//   A. a piece opens in a sidebar beside the list, never over it: the list's column and the sidebar sit side by side,
//      the sidebar's top row holds the title, Copy link and Close, and its grip is a labeled separator (min 320px);
//   B. the grip's width is clamped: never below 320px, a resize stops where 360px of the list is left, and below 900px
//      the sidebar may cover the list; the arrow keys move it, Home returns it to its own width;
//   C. the four-step tracker marks the step a piece is at with the word Now and aria-current, never by color alone;
//   D. the draft opens in a section under the list, in the list's column, with the sidebar still beside it; under the
//      draft: Publish to Internal Library (the one filled button), Ask for changes, Publish to Public Library; Ask for
//      changes opens its box there, with one-click fixes and quiz chips that fill What to change;
//   E. Include a quiz and Keep the document's words as written are sent as booleans on plan, every part and assemble,
//      and the quiz part carries the parts already written; a revision sends both too;
//   F. the draft frame keeps its sandbox; its preview scrolls a contents link (#id) inside the frame instead of
//      following it, and drops an older draft's Ask Sierra chip, while the stored draft keeps every byte;
//   G. the Details form: no group headings, the mock's order, no KB choice, the tag box (comma or Enter adds a chip, an
//      existing spelling wins, chips alphabetical); the record: Where it lives, Based on, Accessibility, Added and
//      edited with times, and the rest under More Details.
//
// Run: node tests/library_open_piece.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SRC = fs.readFileSync("library.js", "utf8");

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));

const NEW_ID = "55555555-5555-5555-5555-555555555555";
const OLD_ID = "77777777-7777-7777-7777-777777777777";
const DRAFT = "66666666-6666-6666-6666-666666666666";
const SIERRA = '<!-- Ask Sierra: a chip in the bottom-right corner opens Sierra in a side bar, as on the CPL Library. -->\n' +
  '<script src="../../sierra/sidebar.js" defer></script>\n';
const DRAFT_HTML = '<!doctype html><html lang="en"><head><title>Module 4.1</title></head><body><main>' +
  '<nav><a href="#h-jst">The JST</a></nav><section aria-labelledby="h-jst"><h2 id="h-jst">The JST</h2><p>Text.</p></section></main>\n' +
  SIERRA + "</body></html>";
const PLAN = { title: "Module 4.1", description: "x", published: "Draft 1", summary: "x", hero: '<div class="hero"></div>',
  sections: [{ id: "h-open", heading: "Open" }, { id: "h-add", heading: "Add" }, { id: "h-take-a-quiz", heading: "Take a Quiz" }] };

function newRec(over) {
  return Object.assign({ id: NEW_ID, slug: "module-4-1", title: "Module 4.1 - Supporting CPL for Veterans",
    kind: "visual", status: "requested", url: null, home: "not_filed", public_listed: false, version: null, seen_by: "team",
    brief: { say: "A training module." }, refresh_note: null, sources: [{ title: "Module 4.1 pasted", url: null, text: "Words." }], versions: [],
    added_by: "Sam", updated_by: "Sam", created_at: "2026-12-13T22:45:00Z", updated_at: "2026-12-13T22:49:00Z",
    public_topics: ["Veterans"], regen: { requested_at: "2026-12-13T22:45:00Z", requested_by: "Sam", publish: "show" } }, over || {});
}
function oldRec(over) {
  return Object.assign({ id: OLD_ID, slug: "adult-ed", title: "Adult Education CPL Starting Points", kind: "visual", status: "approved",
    url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adult-ed/", home: "web", public_listed: true, version: "1",
    seen_by: "public", refresh_note: "Fix the dates.", sources: [{ title: "Notes", url: null, text: "x" }], versions: [],
    added_by: "Ashley", created_at: "2026-11-01T17:00:00Z", updated_at: "2026-11-02T18:00:00Z",
    public_topics: ["MAP platform", "Noncredit CPL"],
    regen: { requested_at: "2026-12-13T20:00:00Z", requested_by: "Sam", publish: "show", quiz: true } }, over || {});
}

function load(rows, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + (opts.hash || "#library/cards"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, posts = [], scrolled = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () { scrolled.push(this.id); };
  Object.defineProperty(w, "innerWidth", { value: opts.vw || 1400, configurable: true });
  w.fetch = function (url, init) {
    url = String(url);
    if (/library-revise-draft/.test(url)) { const b = JSON.parse((init && init.body) || "{}"); posts.push(b); return (opts.onDraft || (() => response(400, {})))(b); }
    if (/cpl_library_drafts/.test(url)) return response(200, [{ html: DRAFT_HTML, slug: "module-4-1", library_id: NEW_ID }]);
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|map_colleges/.test(url)) return response(200, []);
    if (/rest\/v1\/cpl_library\?id=eq\./.test(url) && init && init.method === "PATCH") {
      // The PATCH lands on the record, so the next read sees it.
      const id = decodeURIComponent(url.split("id=eq.")[1].split("&")[0]), body = JSON.parse(init.body || "{}");
      rows.forEach((r) => { if (r.id === id) Object.assign(r, body); });
      return response(200, []);
    }
    return response(200, rows);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, posts, scrolled, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }
function key(w, el, k) { el.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })); }

(async function () {
  // ── A, C: the sidebar and the tracker ──
  {
    const m = load([newRec(), oldRec()]);
    await m.M.activate(); await settle();
    click(m.w, m.root.querySelector('[data-baropen="' + OLD_ID + '"]')); await settle();
    const side = m.doc.getElementById("lib-bar");
    check("A: ⭐ the piece opens in a sidebar beside the list's column", !!side && side.tagName === "ASIDE" && side.classList.contains("lib-side") &&
      side.parentNode.classList.contains("lib-split") && !!side.parentNode.querySelector(":scope > .lib-main #lib-register"));
    const head = side.querySelector(".lib-bhead");
    check("A: its top row holds the title, Copy link and Close, outside the scrolling body",
      !!head && !head.closest(".lib-bbody") && /Adult Education/.test(head.textContent) && !!head.querySelector("[data-barcopy]") && !!head.querySelector("[data-barclose]"));
    check("A: ⭐ no Back to top or Back to list", !/Back to (top|list)/.test(side.textContent) && !side.querySelector("[data-barback]"));
    const grip = side.querySelector("[data-sidegrip]");
    check("A: ⭐ the grip is a labeled vertical separator on the sidebar's inner edge, min 320px", !!grip && grip.getAttribute("role") === "separator" &&
      grip.getAttribute("aria-orientation") === "vertical" && /Resize/.test(grip.getAttribute("aria-label")) && grip.getAttribute("aria-valuemin") === "320" &&
      grip.getAttribute("tabindex") === "0" && side.firstElementChild === grip);
    const css = (m.doc.getElementById("lib-css") || {}).textContent || "";
    check("A: the sidebar stays beside the list (sticky, full height), covers it below 900px, and drops the grip below 560px",
      /\.lib-bbar\.lib-side\{position:sticky;top:0;[^}]*height:100vh;/.test(css) && /@media \(max-width:899px\)\{#library-root \.lib-bbar\.lib-side\{position:fixed;/.test(css) &&
      /@media \(max-width:560px\)\{[^}]*\}#library-root \.lib-sgrip\{display:none;\}/.test(css));
    check("A: the sidebar's CSS keeps 360px of the list beside it", /max-width:calc\(100% - 360px\)/.test(css) && /min-width:320px/.test(css));
    // C: the tracker
    const steps = Array.prototype.map.call(side.querySelectorAll("ol.lib-track > li"), (li) => li);
    const now = steps.filter((li) => li.getAttribute("aria-current") === "step");
    check("C: ⭐ four steps: Requested, Drafting, Review, Published (mock 2 note 5)", steps.length === 4 &&
      steps.map((li) => li.textContent.replace(/^Now/, "").replace(/(in the (Team|Public) Library|Team or Public Library)$/, "").replace(/, (done|to come)$/, "")).join("|") === "Requested|Drafting|Review|Published",
      steps.map((li) => li.textContent).join("|"));
    check("C: ⭐ exactly one step is current, named by aria-current and the word Now (never color alone)",
      now.length === 1 && /^Now/.test(now[0].textContent) && !!now[0].querySelector(".lib-stepnow"));
    check("C: a published piece is at Published, and says where", now.length === 1 && /Publishedin the (Team|Public) Library$/.test(now[0].textContent));
    check("C: steps before it read done to a screen reader", /, done$/.test(steps[0].textContent));
    const sideR = m.root.querySelector("ol.lib-track");
    check("C: the tracker is at the top of the piece's body", !!sideR && side.querySelector(".lib-bbody").firstElementChild === sideR,
      side.querySelector(".lib-bbody").firstElementChild && side.querySelector(".lib-bbody").firstElementChild.outerHTML.slice(0, 120));

    // B: the grip moves the width; the arrow keys, Home
    key(m.w, grip, "ArrowLeft");
    check("B: ⭐ Left on the grip widens the sidebar by 40px", m.M._state.sideW === 480 && m.root.style.getPropertyValue("--lib-side-w") === "480px", String(m.M._state.sideW));
    for (let i = 0; i < 40; i++) key(m.w, m.doc.querySelector("[data-sidegrip]"), "ArrowRight");
    check("B: ⭐ Right never takes it below 320px", m.M._state.sideW === 320, String(m.M._state.sideW));
    for (let i = 0; i < 80; i++) key(m.w, m.doc.querySelector("[data-sidegrip]"), "ArrowLeft");
    check("B: ⭐ Left stops where 360px of the list is left (a 1400px window: 1040px)", m.M._state.sideW === 1040, String(m.M._state.sideW));
    key(m.w, m.doc.querySelector("[data-sidegrip]"), "Home");
    check("B: Home returns it to its own width", m.M._state.sideW === null && !m.root.style.getPropertyValue("--lib-side-w"));
    const clamp = m.M._sideClamp;
    check("B: ⭐ the clamp: 320 at least, the view less 360 at most from 900px up, the window less 12 below it",
      clamp(100, 1400, 1400) === 320 && clamp(5000, 1400, 1400) === 1040 && clamp(600, 1400, 1400) === 600 &&
      clamp(5000, 700, 700) === 688 && clamp(5000, 600, 1000) === 320);
    // The width is no filter, but a repaint keeps it for the visit.
    key(m.w, m.doc.querySelector("[data-sidegrip]"), "ArrowLeft");
    m.M.render();
    check("B: a repaint keeps the width set this visit", m.root.style.getPropertyValue("--lib-side-w") === "480px");
    // Close gives the list its width back.
    click(m.w, m.doc.querySelector("[data-barclose]")); await settle();
    check("A: ⭐ Close puts the list back in full, with no sidebar", !m.doc.getElementById("lib-bar") && !m.root.querySelector(".lib-split"));
  }

  // ── D, E, F: the draft under the list, the flags, the frame ──
  {
    const m = load([newRec({ regen: { requested_at: "2026-12-13T22:45:00Z", requested_by: "Sam", publish: "show" } })], {
      onDraft: (b) => {
        if (b.step === "plan") return response(200, { step: "plan", plan: PLAN });
        if (b.step === "part") return response(200, { step: "part", index: b.index, html: "<section>" + b.index + "</section>" });
        if (b.step === "assemble") return response(200, { draft_id: DRAFT, summary: "Done.", new_piece: true, parts: 3 });
        return response(400, { error: "no step" });
      }
    });
    await m.M.activate(); await settle();
    click(m.w, m.root.querySelector('[data-baropen="' + NEW_ID + '"]')); await settle();
    const side = m.doc.getElementById("lib-bar");
    const nowStep = side.querySelector('ol.lib-track [aria-current="step"]');
    check("C: a requested piece with no draft is at Requested", !!nowStep && /Requested$/.test(nowStep.textContent));
    const quiz = side.querySelector("#dn-quiz-" + NEW_ID), asis = side.querySelector("#dn-asis-" + NEW_ID);
    check("E: ⭐ before drafting, two boxes: Include a quiz and Keep the document's words as written, each labeled",
      !!quiz && !!asis && quiz.type === "checkbox" && /Include a quiz/.test(side.querySelector('label[for="dn-quiz-' + NEW_ID + '"]').textContent) &&
      /Keep the document's words as written/.test(side.querySelector('label[for="dn-asis-' + NEW_ID + '"]').textContent) &&
      !!quiz.closest("form[data-draftnowform]"));
    quiz.checked = true; quiz.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    m.M.render();
    check("E: a tick survives a repaint", m.doc.getElementById("dn-quiz-" + NEW_ID).checked && !m.doc.getElementById("dn-asis-" + NEW_ID).checked);
    await m.M._draftNow(NEW_ID, "Sam"); await settle();
    const steps = m.posts.map((p) => p.step || "revise");
    check("E: the card ran plan, three parts and assemble", steps.join(",") === "plan,part,part,part,assemble", steps.join(","));
    check("E: ⭐ every call sends quiz true and as_written false, as booleans",
      m.posts.length === 5 && m.posts.every((p) => p.quiz === true && p.as_written === false), JSON.stringify(m.posts.map((p) => [p.quiz, p.as_written])));
    const qp = m.posts.filter((p) => p.step === "part" && p.index === 2)[0], p0 = m.posts.filter((p) => p.step === "part" && p.index === 0)[0];
    check("E: ⭐ the quiz part sends the parts already written; the others send none",
      !!qp && Array.isArray(qp.parts) && qp.parts.length === 2 && qp.parts[0] === "<section>0</section>" && !!p0 && !("parts" in p0), JSON.stringify(qp && qp.parts));
  }
  {
    // A ready draft, opened under the list.
    const ready = newRec({ status: "requested", regen: { requested_at: "2026-12-13T22:45:00Z", requested_by: "Sam", publish: "show", quiz: true, as_written: false,
      draft_id: DRAFT, ready_at: "2026-12-13T22:49:00Z", new_piece: true } });
    const m = load([ready], { onDraft: () => response(200, { draft_id: "88888888-8888-8888-8888-888888888888", summary: "Changed." }) });
    await m.M.activate(); await settle();
    await m.M._openDraft(DRAFT, NEW_ID); await settle(); await settle();
    const sec = m.doc.getElementById("lib-draftsec"), side = m.doc.getElementById("lib-bar");
    check("D: ⭐ the draft opens in a section in the list's column, under the list, with the sidebar beside it",
      !!sec && !!sec.closest(".lib-main") && !!side && side.parentNode === sec.closest(".lib-split") &&
      !!(m.doc.getElementById("lib-register").compareDocumentPosition(sec) & m.w.Node.DOCUMENT_POSITION_FOLLOWING));
    check("D: never a bar of its own: the draft is not inside the sidebar", !side.querySelector("#lib-draftframe") && !!sec.querySelector("#lib-draftframe"));
    check("D: the list shrinks while the draft is open", m.root.classList.contains("lib-hasbar"));
    const nowStep = side.querySelector('ol.lib-track [aria-current="step"]');
    check("C: a ready draft is at Review", !!nowStep && /Review$/.test(nowStep.textContent));
    // The sidebar's cleanup (Sam, 2026-12-15).
    check("S: ⭐ at Review the marker reads Ready for", !!nowStep && /^Ready for/.test(nowStep.textContent));
    check("S: ⭐ the status shows once, as Status:, in step with the tracker", /Status: Draft to review/.test(side.textContent) &&
      !/Where it stands/.test(side.textContent) && (side.textContent.match(/Status:/g) || []).length === 1, side.textContent.slice(0, 400));
    // Mock 2 note 7 (Sam's answer, 2026-12-15): Kind and Group are one labeled fact a line.
    const facts = Array.prototype.map.call(side.querySelectorAll("dl.lib-facts dt"), (d) => d.textContent.trim());
    check("S: Kind and Group are labeled facts, one a line", facts.indexOf("Kind:") >= 0 && facts.indexOf("Group:") >= 0 && !side.querySelector(".lib-bmeta"), facts.join("|"));
    check("S: no opening team note, no Seen by chip, no Copy the brief once a draft exists",
      !/Team only until published/.test(side.textContent) && !/Seen by: /.test(side.textContent) && !side.querySelector("[data-brief]"));
    const rev = side.querySelector('button.lib-btn.primary[data-revise="' + NEW_ID + '"]');
    check("S: ⭐ the sidebar's one filled button is Revise, which opens What to change", !!rev && /^Revise/.test(rev.textContent) &&
      Array.prototype.filter.call(side.querySelectorAll("button.lib-btn.primary"), (b) => !b.closest("[hidden]")).length === 1, Array.prototype.map.call(side.querySelectorAll("button.lib-btn.primary"), (b) => b.textContent).join("|"));
    const acts = Array.prototype.map.call(sec.querySelectorAll("form[data-regenokform] button"), (b) => b.textContent.replace(/\s+/g, " ").trim());
    check("D: ⭐ under the draft: Publish to Internal Library, Ask for changes, Publish to Public Library", acts.length === 3 &&
      acts[0] === "Publish to Internal Library" && /^Ask for changes/.test(acts[1]) && /^Publish to Public Library/.test(acts[2]), acts.join(" | "));
    const internal = sec.querySelector("form[data-regenokform] button[type=submit]");
    check("D: ⭐ Publish to Internal Library is the one filled button; the other two are underlined words",
      !!internal && internal.classList.contains("lib-btn") && internal.classList.contains("primary") &&
      sec.querySelectorAll("form[data-regenokform] button.lib-word").length === 2);
    check("D: the sidebar holds no second set of those steps", !side.querySelector("form[data-regenokform]"));
    check("D: no second Open the draft beside the open draft", !sec.querySelector("[data-draftopen]"));
    // F: the frame
    const frame = m.doc.getElementById("lib-draftframe"), srcdoc = frame.getAttribute("srcdoc") || frame.srcdoc;
    check("F: the frame keeps its sandbox, with no allow-same-origin", !/allow-same-origin/.test(frame.getAttribute("sandbox")) && /allow-scripts/.test(frame.getAttribute("sandbox")));
    check("F: ⭐ an older draft's Ask Sierra chip is not in COBI's preview", !/sierra\/sidebar\.js/.test(srcdoc) && !/<!-- Ask Sierra:/.test(srcdoc));
    check("F: ⭐ and the stored draft keeps it, untouched", m.M._state.draftView[DRAFT].html.indexOf(SIERRA) >= 0);
    check("F: the preview carries the contents-link script", /<script data-cpl-anchors>/.test(srcdoc));
    {
      // Run the preview as the frame would, and click the contents link.
      const fd = new JSDOM(srcdoc.replace(/<base[^>]*>/, ""), { url: "https://example.org/frame", runScripts: "dangerously" });
      const fw = fd.window, hits = [];
      fw.HTMLElement.prototype.scrollIntoView = function () { hits.push(this.id); };
      const a = fw.document.querySelector('a[href="#h-jst"]');
      const ev = new fw.MouseEvent("click", { bubbles: true, cancelable: true });
      a.dispatchEvent(ev);
      check("F: ⭐ a #id click inside the frame scrolls to the id and never navigates (no about:srcdoc)",
        ev.defaultPrevented && hits[0] === "h-jst" && fw.location.href === "https://example.org/frame", JSON.stringify(hits) + " " + fw.location.href);
      const out = fw.document.createElement("a"); out.href = "https://example.org/other"; out.textContent = "x"; fw.document.body.appendChild(out);
      const ev2 = new fw.MouseEvent("click", { bubbles: true, cancelable: true });
      out.addEventListener("click", (e) => e.preventDefault());
      out.dispatchEvent(ev2);
      check("F: a link elsewhere is left to the page", hits.length === 1);
    }
    // D: Ask for changes, its chips
    click(m.w, sec.querySelector('[data-revise="' + NEW_ID + '"]')); await settle();
    // Sam, 2026-12-15: "move all the redrafting choices into the sidebar". The box opens beside the draft, never under it.
    const sec2 = m.doc.getElementById("lib-draftsec"), side2 = m.doc.getElementById("lib-bar");
    const box = side2 && side2.querySelector("form[data-cboxform]");
    check("D: ⭐ Ask for changes opens its box in the sidebar, the draft still open", !!box && !!sec2.querySelector("#lib-draftframe") &&
      !sec2.querySelector("form[data-cboxform]") && m.doc.querySelectorAll("form[data-cboxform]").length === 1);
    check("D: the publish steps stay under the draft while the box is open", !!sec2.querySelector("form[data-regenokform]"));
    check("D: ⭐ the box's filled button reads Revise", /^Revise$/.test(box.querySelector('button[type="submit"]').textContent), box.querySelector('button[type="submit"]').textContent);
    const chips = box ? Array.prototype.map.call(box.querySelectorAll("[data-askchip]"), (b) => b.textContent) : [];
    check("D: ⭐ the box offers one-click common fixes and, for a draft with a quiz, the quiz's own", chips.indexOf("Format the contents list as one plain list") >= 0 &&
      chips.indexOf("Make the quiz harder") >= 0 && chips.indexOf("Remove the quiz") >= 0 && chips.indexOf("Add a quiz") < 0, chips.join(" | "));
    const t = m.doc.getElementById("cb-instr-" + NEW_ID);
    const fix = box.querySelector('[data-asktext="Format the contents list as one plain list"]');
    click(m.w, fix);
    check("D: ⭐ a chip fills What to change and reads pressed", t.value === "Format the contents list as one plain list." && fix.getAttribute("aria-pressed") === "true", t.value);
    click(m.w, box.querySelector('[data-asktext="Remove the quiz"]'));
    check("D: a second chip adds its words after the first", t.value === "Format the contents list as one plain list. Remove the quiz.", t.value);
    click(m.w, fix);
    check("D: a chip clicked again takes its words out", t.value === "Remove the quiz." && fix.getAttribute("aria-pressed") === "false", t.value);
    // The request: Remove the quiz turns the quiz flag off for the revision.
    box.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true })); await settle(); await settle(); await settle();
    const patch = m.posts.length ? m.posts[m.posts.length - 1] : null;
    check("E: ⭐ a revision sends quiz and as_written; Remove the quiz sends quiz false", !!patch && patch.quiz === false && patch.as_written === false && patch.id === NEW_ID,
      JSON.stringify(m.posts));
  }
  {
    // A revision of a published piece with a saved quiz sends the record's flags.
    const ready = oldRec({ regen: { requested_at: "2026-12-13T20:00:00Z", requested_by: "Sam", publish: "show", quiz: true, as_written: true } });
    const m = load([ready], { onDraft: () => response(200, { draft_id: DRAFT, summary: "Done." }) });
    await m.M.activate(); await settle();
    await m.M._draftNow(OLD_ID, "Sam"); await settle();
    check("E: ⭐ a revision with no box ticked sends the record's saved flags", m.posts.length === 1 && m.posts[0].quiz === true && m.posts[0].as_written === true && !m.posts[0].step,
      JSON.stringify(m.posts));
  }
  // ── G: the Details form and the record ──
  {
    const m = load([newRec(), oldRec()]);
    await m.M.activate(); await settle();
    click(m.w, m.root.querySelector('[data-baropen="' + NEW_ID + '"]')); await settle();
    const form = m.doc.querySelector("form.lib-detform");
    const labels = Array.prototype.map.call(form.querySelectorAll("dl.lib-dets label"), (l) => l.textContent.trim());
    const order = ["Seen by:", "Made specifically for:", "Part of a set of documents:", "Tags:", "Made by:"];
    const at = order.map((x) => labels.indexOf(x));
    check("G: ⭐ the form's fields in the mock's order: Seen by, Made specifically for, Part of a set of documents, the tag box, Made by",
      at.every((x) => x >= 0) && at.every((x, i) => i === 0 || x > at[i - 1]), labels.join(" | "));
    check("G: ⭐ no group headings and no KB choice", !form.querySelector("h4,h5,legend,fieldset") && !m.doc.getElementById("le-knowledge") && !m.doc.getElementById("le-kbnote") && !/Knowledge/.test(form.textContent));
    check("G: Part of a set of documents is optional, with a placeholder hint", /Optional/.test(m.doc.getElementById("le-project").getAttribute("placeholder")));
    const kind = m.doc.getElementById("le-forkind"); kind.value = "agency"; kind.dispatchEvent(new m.w.Event("change", { bubbles: true })); await settle();
    const fname = m.doc.getElementById("le-forname");
    check("G: Made specifically for takes a new entry, offering the names already in use", !!fname && fname.getAttribute("list") === "lib-for-names" && !!m.doc.getElementById("lib-for-names"));
    // Tags
    const box = m.doc.getElementById("le-kwadd");
    box.value = "map platform"; key(m.w, box, ",");
    let chips = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwlist > li > span"), (x) => x.textContent);
    check("G: ⭐ a comma adds the tag, and another piece's spelling wins (MAP platform)", chips.indexOf("MAP platform") >= 0 && chips.indexOf("map platform") < 0, JSON.stringify(chips));
    const box2 = m.doc.getElementById("le-kwadd"); box2.value = "Apprenticeship"; key(m.w, box2, "Enter");
    chips = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwlist > li > span"), (x) => x.textContent);
    check("G: ⭐ Enter adds too, and the chips read alphabetically", chips.join("|") === "Apprenticeship|MAP platform|Veterans", JSON.stringify(chips));
    const box3 = m.doc.getElementById("le-kwadd"); box3.value = "VETERANS"; key(m.w, box3, "Enter");
    chips = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwlist > li > span"), (x) => x.textContent);
    check("G: the same tag in other letters is not added twice", chips.length === 3, JSON.stringify(chips));
    // The Add word beside the box (Sam, 2026-12-15: "it wasn't clear that i should do that. need an add button").
    const addW = m.doc.querySelector("[data-kwaddbtn]");
    const box4 = m.doc.getElementById("le-kwadd"); box4.value = "Counseling"; click(m.w, addW);
    chips = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwlist > li > span"), (x) => x.textContent);
    check("G: ⭐ the Add word beside the box adds the tag, and the box keeps the focus",
      !!addW && addW.textContent === "Add" && addW.tagName === "BUTTON" && chips.indexOf("Counseling") >= 0 && m.doc.activeElement === m.doc.getElementById("le-kwadd"), JSON.stringify(chips));
    const used = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwpick [data-kwpick]"), (b) => b.getAttribute("data-kwpick"));
    check("G: tags already in use are offered to click", used.indexOf("Noncredit CPL") >= 0, JSON.stringify(used));
    const css = (m.doc.getElementById("lib-css") || {}).textContent || "";
    check("G: tag chips have 6px corners", /\.lib-kwchips\.edit li,#library-root \.lib-kwpick \.lib-word\{border-radius:6px;\}/.test(css));
    // The record
    const rec = m.doc.querySelector(".lib-details dl.lib-rec");
    const dts = rec ? Array.prototype.map.call(rec.querySelectorAll("dt"), (x) => x.textContent) : [];
    check("G: ⭐ the record: Where it lives, Based on, Accessibility, Added and edited", dts.join("|") === "Where it lives|Based on|Accessibility|Added and edited", dts.join("|"));
    check("G: Based on names the documents it is drafted from", /Module 4\.1 pasted/.test(rec.textContent) && !/Works from/.test(m.root.textContent));
    const added = rec.querySelectorAll("dd")[3].textContent;
    check("G: ⭐ Added and edited each carry a time", /Added by Sam, December 13, 2026, \d{1,2}:\d{2} (AM|PM); last edited by Sam, December 13, 2026, \d{1,2}:\d{2} (AM|PM)\./.test(added), added);
    const more = m.doc.querySelector(".lib-details details.lib-moredet");
    check("G: ⭐ the rest folds under More Details", !!more && more.querySelector("summary").textContent === "More details" && /Who can open it now/.test(more.textContent));
    check("G: Save waits until a field changes; sorting the saved tags is no change", m.doc.getElementById("le-dirty").hidden === false);
  }
  {
    // Opening a piece whose tags are stored out of order shows them sorted, and that alone is no change.
    const m = load([oldRec({ public_topics: ["Noncredit CPL", "MAP platform"] })]);
    await m.M.activate(); await settle();
    click(m.w, m.root.querySelector('[data-baropen="' + OLD_ID + '"]')); await settle();
    const chips = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwlist > li > span"), (x) => x.textContent);
    check("G: stored tags read alphabetically", chips.join("|") === "MAP platform|Noncredit CPL", JSON.stringify(chips));
    check("G: ⭐ sorting the stored tags does not show Save", m.doc.getElementById("le-dirty").hidden === true);
  }

  let pass = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "ok   " : "FAIL ") + name + (ok || !why ? "" : "  -- " + why)); if (ok) pass++; }
  console.log("library_open_piece.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
