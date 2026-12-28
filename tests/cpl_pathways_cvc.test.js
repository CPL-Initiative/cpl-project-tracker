// CPL Pathways: CVC on a course card and "Listed on CVC" in its sidebar (Sam, 2026-12-15: "CVC chips on CPL Pathways as a
// live lookup in the visitor's browser, with no harvest and nothing stored").
//
// The visitor's browser asks the California Virtual Campus course search whether one course is in CVC's catalog.
// Guards the failure modes:
//   (a) nothing is asked as the page loads: neither CVC nor the college id file;
//   (b) a pointer resting on a card asks once, with the code's spaces removed and the college's CVC id, sending no
//       cookies and no referrer; a match shows CVC, linking to CVC's page for the course, with its note;
//   (c) the answer is kept for the visit: a second hover, focus and the sidebar ask nothing more, and the sidebar
//       shows the link with the note in plain sight;
//   (d) no match shows nothing and is kept; a result whose code only starts with the course's, or whose id is not
//       "course-<number>", is no match;
//   (e) an error or a refused answer shows nothing and is not kept, so a later hover asks again;
//   (f) one request is in flight at a time, and the newest card asked goes next;
//   (g) a request ends at three seconds, showing nothing, and the next one goes;
//   (h) a pointer passing over a card asks nothing;
//   (i) a college the id file does not name asks CVC nothing; a failed read of the file asks CVC nothing;
//   (j) a code with punctuation matches CVC's code with it removed;
//   (k) the id file names each college once with a whole-number id, Cerritos as 480, and the site publishes it.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_cvc.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const IDS = JSON.parse(fs.readFileSync("kb/reference/cvc_college_ids.json", "utf8"));
const TIP = "Listed in the California Virtual Campus catalog; check CVC for sections this term.";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const HOVER = 260; // the card waits 150 ms before it asks

// cvcAnswer(query, universityId, n) answers one CVC search: an object, an Error (the fetch rejects), a number (that
// HTTP status), or a promise of any of them (a held request).
function freshWindow(cvcAnswer, idsAnswer) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-pathways-root"></div></body></html>',
    { runScripts: "outside-only", url: "https://example.org/cpl/" });
  const w = dom.window, cvc = [], ids = [], opts = [];
  function reply(got) {
    if (got instanceof Error) return Promise.reject(got);
    if (typeof got === "number") return Promise.resolve({ ok: false, status: got, json: () => Promise.resolve({}) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(got) });
  }
  w.fetch = function (url, o) {
    const u = String(url);
    if (/search\.cvc\.edu/.test(u)) {
      cvc.push(u); opts.push(o || {});
      const q = new URL(u).searchParams;
      const got = cvcAnswer ? cvcAnswer(q.get("query"), q.get("university_id"), cvc.length) : { results: [] };
      return Promise.resolve(got).then(reply);
    }
    if (/cvc_college_ids\.json/.test(u)) {
      ids.push(u);
      return reply(idsAnswer === undefined ? IDS : idsAnswer);
    }
    return reply([]);
  };
  w.eval(DATA); w.eval(ROEP); w.eval(SRC);
  DRIVE.withPage(w);
  w.Element.prototype.scrollIntoView = function () {};
  return { w, cvc, ids, opts, T: w.CPL_PATHWAYS_TAB, root: w.document.getElementById("cpl-pathways-root") };
}
function record(w, college, control) {
  return w.CPL_PATHWAYS_ROEP.programs.find((p) => p.college === college && String(p.control_number) === String(control));
}
function tile(root, code) { return DRIVE.cardOf(root.ownerDocument.defaultView, root, code); }
function fire(w, node, type) { node.dispatchEvent(new w.Event(type, { bubbles: type !== "mouseenter" && type !== "mouseleave" })); }
function link(node) { return node && node.querySelector("a.cplpw-cvc"); }
const HED110 = { results: [{ id: "course-1049277", text: "HED110 Drugs And Health", results: 2, number: 110 }] };

(async function () {
  // (a), (b), (c): load, the first ask, and the kept answer.
  {
    const { w, T, root, cvc, ids, opts } = freshWindow((q) => q === "HED110" ? HED110 : { results: [] });
    T._renderRoepProgram(root, record(w, "Cerritos College", 41982));
    await wait(HOVER);
    const t = tile(root, "HED 110");
    check("(a) the record draws its cards", !!t && root.querySelectorAll(".cplpw-rtile").length > 3);
    check("(a) nothing asks CVC as the page loads", cvc.length === 0, cvc);
    check("(a) the college id file is not read as the page loads", ids.length === 0, ids);
    check("(a) no card says Listed on CVC before it is asked", root.querySelectorAll(".cplpw-cvc").length === 0);

    fire(w, t, "mouseenter");
    check("(b) the card waits a moment before it asks", cvc.length === 0);
    await wait(HOVER);
    check("(b) a pointer resting on the card reads the id file once", ids.length === 1, ids);
    check("(b) and asks CVC once", cvc.length === 1, cvc);
    const u = cvc[0] ? new URL(cvc[0]) : null;
    check("(b) at CVC's search", u && u.origin + u.pathname === "https://search.cvc.edu/api/search.json", cvc[0]);
    check("(b) with the code's spaces removed", u && u.searchParams.get("query") === "HED110", cvc[0]);
    check("(b) and Cerritos's CVC id", u && u.searchParams.get("university_id") === "480", cvc[0]);
    check("(b) sending no cookies and no referrer", opts[0] && opts[0].credentials === "omit" && opts[0].referrerPolicy === "no-referrer", opts[0]);
    const a = link(t);
    check("(b) a match shows the word CVC, named Listed on CVC", a && a.textContent === "CVC" && a.getAttribute("aria-label") === "Listed on CVC", a && a.outerHTML);
    check("(b) and the code and the units keep their places on either side of it", a && [...t.querySelector(".cplpw-rtop").children].map((n) => n.className).join(" ") === "cplpw-rcode cplpw-cvcslot u" &&
      t.querySelector(".cplpw-rtop > .u").textContent === "3 units", t.querySelector(".cplpw-rtop").innerHTML);
    check("(b) linking to CVC's page for the course", a && a.href === "https://search.cvc.edu/courses/1049277", a && a.href);
    check("(b) in a new tab, handing CVC no opener or referrer", a && a.target === "_blank" && /noopener/.test(a.rel) && /noreferrer/.test(a.rel));
    check("(b) the link sits in the card's top row, after the code", a && a.closest(".cplpw-rtop") && a.parentNode.previousElementSibling &&
      a.parentNode.previousElementSibling.classList.contains("cplpw-rcode"));
    const tip = a && w.document.getElementById(a.getAttribute("aria-describedby"));
    check("(b) its note is Sam's sentence, tied to the link", tip && tip.textContent === TIP && tip.getAttribute("role") === "tooltip", tip && tip.textContent);
    check("(b) the note waits for the pointer or focus", tip && tip.hidden === true);
    if (a) fire(w, a, "mouseenter");
    check("(b) and shows on hover", tip && tip.hidden === false);
    if (a) fire(w, a, "mouseleave");
    if (a) a.dispatchEvent(new w.Event("focus"));
    check("(b) and on focus", tip && tip.hidden === false);
    if (a) a.dispatchEvent(new w.Event("blur"));
    check("(b) no other card gained the words", root.querySelectorAll(".cplpw-rtile a.cplpw-cvc").length === 1);

    fire(w, t, "mouseleave"); fire(w, t, "mouseenter");
    await wait(HOVER);
    fire(w, t, "focusin");
    await wait(30);
    check("(c) a second hover and focus ask CVC nothing more", cvc.length === 1 && ids.length === 1, cvc.length);
    check("(c) and the card keeps one link", t.querySelectorAll("a.cplpw-cvc").length === 1);
    t.querySelector(".cplpw-rcode").dispatchEvent(new w.Event("click", { bubbles: true }));
    await wait(40);
    const sideEl = w.document.getElementById("cplpw-cside");
    const sa = link(sideEl);
    check("(c) the sidebar opens on the kept answer, asking nothing", !!sideEl && cvc.length === 1, cvc.length);
    check("(c) and shows the link to the same page", sa && sa.textContent === "Listed on CVC" && sa.href === "https://search.cvc.edu/courses/1049277");
    check("(c) with the note in plain sight beside it", sa && sa.parentNode.querySelector(".note") && sa.parentNode.querySelector(".note").textContent === TIP);
    w.close();
  }

  // (c2) The sidebar is itself a way in: opening it asks, and both the sidebar and the card show the link.
  {
    const { w, T, root, cvc } = freshWindow((q) => q === "HED110" ? HED110 : { results: [] });
    T._renderRoepProgram(root, record(w, "Cerritos College", 41982));
    await wait(40);
    const t = tile(root, "HED 110");
    t.querySelector(".cplpw-rcode").dispatchEvent(new w.Event("click", { bubbles: true }));
    await wait(60);
    check("(c2) opening the sidebar asks CVC once", cvc.length === 1, cvc);
    check("(c2) the sidebar shows the link", !!link(w.document.getElementById("cplpw-cside")));
    check("(c2) and so does the card", !!link(t));
    w.close();
  }

  // (v) A card in view shows its chip with no pointer on it (Sam, 2026-12-28); one below the fold asks nothing yet.
  {
    const { w, T, root, cvc } = freshWindow((q) => q === "HED110" ? HED110 : { results: [] });
    let tell; const watched = [];
    w.IntersectionObserver = function (fn) { tell = fn; this.observe = (n) => watched.push(n); this.unobserve = () => {}; this.disconnect = () => {}; };
    T._renderRoepProgram(root, record(w, "Cerritos College", 41982));
    await wait(40);
    const seen = [tile(root, "HED 100"), tile(root, "HED 110")];
    check("(v) every card is watched, and none asks before it is seen", watched.length > 3 && cvc.length === 0, [watched.length, cvc.length]);
    tell(seen.map((n) => ({ target: n, isIntersecting: true })));
    await wait(80);
    check("\u2b50 (v) the cards in view are asked, in page order, with no pointer on them", cvc.map(String).length === 2 && /HED100/.test(JSON.stringify(cvc[0])) && /HED110/.test(JSON.stringify(cvc[1])), cvc);
    check("\u2b50 (v) and the listed one shows its CVC chip at rest", !!link(tile(root, "HED 110")) && !link(tile(root, "HED 100")));
    const late = tile(root, "HED 201"); late.remove();
    tell([{ target: late, isIntersecting: true }]);
    await wait(40);
    check("(v) a card no longer on the page is not asked for", cvc.length === 2, cvc);
  }

  // (d) No match shows nothing and is kept.
  {
    const answers = {
      HED100: { results: [] },
      HED110: { results: [{ id: "course-7", text: "HED110L Drugs And Health Lab" }, { id: "course-8", text: "HED1100 Another" }] },
      HED201: { results: [{ id: "javascript:alert(1)", text: "HED201 Wrong Id" }, { id: "course-12x", text: "HED201 Wrong Id" }, { id: 9, text: "HED201" }] },
      HED202: { results: "not a list" }
    };
    const { w, T, root, cvc } = freshWindow((q) => answers[q] || { results: [] });
    T._renderRoepProgram(root, record(w, "Cerritos College", 41982));
    await wait(40);
    for (const code of ["HED 100", "HED 110", "HED 201", "HED 202"]) { fire(w, tile(root, code), "focusin"); await wait(40); }
    check("(d) each card asked once", cvc.length === 4, cvc);
    check("(d) an empty answer shows nothing", !link(tile(root, "HED 100")));
    check("(d) a code that only starts with the course's is no match", !link(tile(root, "HED 110")));
    check("(d) an id that is not course-<number> is no match", !link(tile(root, "HED 201")));
    check("(d) an answer in another shape shows nothing", !link(tile(root, "HED 202")));
    fire(w, tile(root, "HED 100"), "focusin");
    await wait(40);
    check("(d) no match is kept: the card asks nothing more", cvc.length === 4, cvc.length);
    w.close();
  }

  // (e) An error shows nothing and is not kept.
  {
    let n = 0;
    const { w, T, root, cvc } = freshWindow((q) => {
      n++;
      if (q === "HED110") return n === 1 ? new Error("network") : HED110;
      if (q === "HED100") return 503;
      return { results: [] };
    });
    T._renderRoepProgram(root, record(w, "Cerritos College", 41982));
    await wait(40);
    const t = tile(root, "HED 110");
    fire(w, t, "focusin");
    await wait(40);
    check("(e) a failed request shows nothing", cvc.length === 1 && !link(t));
    fire(w, tile(root, "HED 100"), "focusin");
    await wait(40);
    check("(e) a refused answer shows nothing", cvc.length === 2 && !link(tile(root, "HED 100")));
    fire(w, t, "focusin");
    await wait(40);
    check("(e) the error is not kept: a later ask goes to CVC again", cvc.length === 3, cvc.length);
    check("(e) and shows the link once CVC answers", !!link(t));
    w.close();
  }

  // (f) One request in flight; the newest card asked goes next.
  {
    const held = [];
    const { w, T, root, cvc } = freshWindow((q) => new Promise((res) => held.push({ q, res })));
    T._renderRoepProgram(root, record(w, "Cerritos College", 41982));
    await wait(40);
    for (const code of ["HED 100", "HED 110", "HED 201"]) { fire(w, tile(root, code), "focusin"); await wait(20); }
    check("(f) three cards asked, one request in flight", cvc.length === 1 && held.length === 1 && held[0].q === "HED100", cvc);
    held[0].res({ results: [] });
    await wait(30);
    check("(f) the next request goes when the first ends", cvc.length === 2, cvc.length);
    check("(f) and it is the newest card asked", held[1] && held[1].q === "HED201", held[1] && held[1].q);
    held[1].res({ results: [{ id: "course-5", text: "HED201 Fitness" }] });
    await wait(30);
    check("(f) then the one before it", cvc.length === 3 && held[2].q === "HED110", cvc);
    check("(f) each answer lands on its own card", !!link(tile(root, "HED 201")) && !link(tile(root, "HED 100")));
    held[2].res(HED110);
    await wait(30);
    check("(f) the last one too", !!link(tile(root, "HED 110")));
    w.close();
  }

  // (g) A request ends at three seconds.
  {
    const { w, T, root, cvc } = freshWindow((q) => q === "HED100" ? new Promise(() => {}) : HED110);
    T._renderRoepProgram(root, record(w, "Cerritos College", 41982));
    await wait(40);
    fire(w, tile(root, "HED 100"), "focusin");
    await wait(20);
    fire(w, tile(root, "HED 110"), "focusin");
    await wait(2700);
    check("(g) a request CVC never answers holds the line for under three seconds", cvc.length === 1, cvc.length);
    await wait(500);
    check("(g) it ends at three seconds and the next one goes", cvc.length === 2, cvc.length);
    check("(g) the unanswered card shows nothing", !link(tile(root, "HED 100")));
    check("(g) the next card shows its link", !!link(tile(root, "HED 110")));
    w.close();
  }

  // (h) A pointer passing over asks nothing.
  {
    const { w, T, root, cvc, ids } = freshWindow(() => HED110);
    T._renderRoepProgram(root, record(w, "Cerritos College", 41982));
    await wait(40);
    for (const code of ["HED 100", "HED 110", "HED 201"]) { const t = tile(root, code); fire(w, t, "mouseenter"); await wait(30); fire(w, t, "mouseleave"); }
    await wait(HOVER);
    check("(h) a pointer passing over three cards asks nothing", cvc.length === 0 && ids.length === 0, cvc);
    w.close();
  }

  // (i) No id, no lookup.
  {
    const less = { colleges: Object.assign({}, IDS.colleges) };
    delete less.colleges["Cerritos College"];
    const one = freshWindow(() => HED110, less);
    one.T._renderRoepProgram(one.root, record(one.w, "Cerritos College", 41982));
    await wait(40);
    fire(one.w, tile(one.root, "HED 110"), "focusin");
    await wait(40);
    check("(i) a college the id file does not name asks CVC nothing", one.ids.length === 1 && one.cvc.length === 0, one.cvc);
    check("(i) and shows nothing", !link(tile(one.root, "HED 110")));
    one.w.close();
    for (const bad of [404, new Error("offline"), { colleges: { "Cerritos College": "480&x=1" } }, { colleges: { "Cerritos College": null } }]) {
      const two = freshWindow(() => HED110, bad);
      two.T._renderRoepProgram(two.root, record(two.w, "Cerritos College", 41982));
      await wait(40);
      fire(two.w, tile(two.root, "HED 110"), "focusin");
      await wait(40);
      check("(i) an id file that is missing, unread or not a whole number asks CVC nothing: " + (bad instanceof Error ? "error" : JSON.stringify(bad)),
        two.cvc.length === 0 && !link(tile(two.root, "HED 110")), two.cvc);
      two.w.close();
    }
  }

  // (j) Punctuation in the code.
  {
    const { w, T, root, cvc } = freshWindow((q) => q === "IWAP40.50" ? { results: [{ id: "course-321", text: "IWAP4050 Reinforcing Iron I" }] }
      : q === "IWAP40.07" ? { results: [{ id: "course-322", text: "IWAP-40.07 Orientation" }] } : { results: [] });
    T._renderRoepProgram(root, record(w, "Cerritos College", 42158));
    await wait(40);
    fire(w, tile(root, "IWAP 40.50"), "focusin"); await wait(40);
    fire(w, tile(root, "IWAP 40.07"), "focusin"); await wait(40);
    check("(j) the query keeps the code's punctuation and drops its spaces", cvc.length === 2 && new URL(cvc[0]).searchParams.get("query") === "IWAP40.50", cvc);
    const a = link(tile(root, "IWAP 40.50"));
    check("(j) IWAP 40.50 matches CVC's IWAP4050", a && a.href === "https://search.cvc.edu/courses/321", a && a.href);
    check("(j) and CVC's IWAP-40.07 matches IWAP 40.07", !!link(tile(root, "IWAP 40.07")));
    w.close();
  }

  // (k) The id file.
  {
    const c = IDS.colleges || {};
    const names = Object.keys(c), vals = names.map((n) => c[n]);
    check("(k) Cerritos is 480", c["Cerritos College"] === 480, c["Cerritos College"]);
    check("(k) every id is a whole number", vals.length > 100 && vals.every((v) => Number.isInteger(v) && v > 0), vals.length);
    check("(k) no two colleges share an id", new Set(vals).size === vals.length);
    check("(k) the colleges CVC's filter does not name are left out", (IDS._not_in_cvc_filter || []).length > 0 && IDS._not_in_cvc_filter.every((n) => !(n in c)));
    check("(k) the file says where and when it was read", /search\.cvc\.edu/.test(IDS._source || "") && /^\d{4}-\d{2}-\d{2}$/.test(IDS._read || ""));
    const allow = fs.readFileSync(".github/pages_allowlist.txt", "utf8");
    check("(k) the site publishes the file the page reads", /^publish kb\/reference\/cvc_college_ids\.json$/m.test(allow));
    check("(k) the page reads that path", /"kb\/reference\/cvc_college_ids\.json"/.test(SRC));
    check("(k) nothing is stored: the lookup touches no browser storage", !/cvc[^\n]*(localStorage|sessionStorage)/i.test(SRC));
  }

  let failed = 0;
  for (const [name, ok, why] of results) {
    if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
  }
  console.log((results.length - failed) + "/" + results.length + " checks passed");
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
