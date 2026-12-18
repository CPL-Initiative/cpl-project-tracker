// My CPL Stories: the Organization selector and the Audience multi-select (items F and G of Sam's testing on #5045,
// relayed by COBIx 2026-12-18; S839). What fails without each guard:
//
//   O1-O3  the organization: the list opens on CPL Initiative and hides another organization's stories, the counts
//          follow it, and a story's organization saves from its panel.
//   A1-A3  the audiences: a story saves several at once, as a list, in the list's order; Add audience writes the new
//          audience to cpl_story_audiences, tags the open story, and offers it in the picker and the gallery.
//   G1-G3  the audience gallery: #cpl-stories/cards/<audience> opens the Cards view on that audience, shows only the
//          stories tagged with it, and the address follows a pick.
//   V1     a new visit forgets the organization and the audience (tabs never remember a filter).
//   M1     before the migration applies, the panel shows neither field and a save sends neither.
//
// Run from repo root: `node tests/cpl_stories_org_audience.test.js` (or `npm test`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("cpl_stories.js", "utf8");
const base = { path: "", units: "9", headline: "", story: "", full_story: "", quote: "", rating: null, status: "Draft", status_why: "",
  look: [], consent: "Not recorded", release: {}, photo_path: null, photo_url: "", original_path: null, frame: {}, source: "", web: {},
  updated_at: "2026-12-18T12:00:00Z", photos: [], show_logo: false, display_order: null };
const ROWS = [
  Object.assign({}, base, { id: "11111111-1111-1111-1111-111111111111", story_key: "ana", display_name: "Ana R.", college: "Norco College",
    organization: "CPL Initiative", audiences: ["prospective-cpl-students"] }),
  Object.assign({}, base, { id: "22222222-2222-2222-2222-222222222222", story_key: "ben", display_name: "Ben T.", college: "North Orange Continuing Education",
    organization: "CPL Initiative", audiences: ["adult-ed-noncredit", "general-public"] }),
  Object.assign({}, base, { id: "33333333-3333-3333-3333-333333333333", story_key: "fay", display_name: "Fay L.", college: "Chaffey College",
    organization: "Finance", audiences: ["adult-ed-noncredit"] })
];
const AUDS = [["prospective-cpl-students", "Prospective CPL students"], ["current-cpl-students", "Current CPL students"],
  ["faculty-counselors", "Faculty and counselors"], ["college-administrators", "College administrators"], ["general-public", "General public"],
  ["adult-ed-noncredit", "Adult ed / non-credit"], ["apprenticeship-journeyworker", "Apprenticeship and journey worker"], ["high-school", "High school"]]
  .map((a, i) => ({ slug: a[0], label: a[1], sort: (i + 1) * 10 }));
function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status, json: () => Promise.resolve(body),
    text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), blob: () => Promise.resolve({}) });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function load(hash, opt) {
  opt = opt || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-stories-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, sent = [];
  w.localStorage.setItem("cpl_team_pass", "the-phrase");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { viewAddress: () => {},
    arrival: (tab) => { const h = w.location.hash.replace(/^#/, ""); return h.indexOf(tab + "/") === 0 ? h.slice(tab.length + 1).split("/").map(decodeURIComponent) : null; } };
  w.CPL_TABS = { current: () => "cpl-stories" };
  w.CPL_STORY_HERO = { header: () => "", headerCss: () => "", wireHeader: () => {} };
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    const method = init.method || "GET";
    sent.push({ url, method, body: init.body });
    if (/\/storage\/v1\//.test(url)) return response(400, { error: "not_found" });
    if (/cpl_story_audiences/.test(url)) {
      if (method === "GET") return opt.noCol ? response(404, "PGRST205 Could not find the table") : response(200, AUDS);
      return response(201, [JSON.parse(init.body)]);
    }
    if (/cpl_stories/.test(url) && method === "GET") {
      return response(200, ROWS.map((r) => {
        const c = JSON.parse(JSON.stringify(r));
        if (opt.noCol) { delete c.organization; delete c.audiences; }
        return c;
      }));
    }
    if (/cpl_stories/.test(url)) {
      const id = (url.match(/id=eq\.([^&]+)/) || [])[1], old = ROWS.filter((r) => r.id === id)[0] || {};
      return response(200, [Object.assign({}, old, JSON.parse(init.body), { updated_at: "2026-12-18T14:00:00Z" })]);
    }
    return response(404, "");
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, sent, M: w.CPL_STORIES_TAB };
}
function click(m, sel) { const b = m.doc.querySelector(sel); if (b) b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); return !!b; }
function change(m, el, v) { if (typeof v === "boolean") el.checked = v; else el.value = v; el.dispatchEvent(new m.w.Event("change", { bubbles: true })); }
const names = (m, sel) => Array.from(m.doc.querySelectorAll(sel + " [data-open]")).map((b) => b.textContent).sort().join(",");
const writes = (m, re) => m.sent.filter((x) => x.method !== "GET" && re.test(x.url));
const lastBody = (m, re) => { const w = writes(m, re); return w.length ? JSON.parse(w[w.length - 1].body) : {}; };

(async function () {
  // ── O. the organization ──
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const sel = m.doc.getElementById("cst-org");
    check("O1: ⭐ the Organization selector sits above the list and opens on CPL Initiative",
      !!sel && sel.value === "CPL Initiative" && m.M._state.org === "CPL Initiative" &&
      Array.from(sel.options).map((o) => o.value).join("|") === "CPL Initiative|Finance|Communications|Academic Affairs|Chancellor's Office" &&
      !!(sel.compareDocumentPosition(m.doc.getElementById("cst-list")) & 4), sel && sel.value);
    check("O1: ⭐ another organization's story is hidden; CPL Initiative's show", names(m, ".cst-t") === "Ana R.,Ben T.", names(m, ".cst-t"));
    const all = m.doc.querySelector('.cst-cards [data-filter="all"] b');
    check("O2: the counts follow the organization", all && all.textContent === "2", all && all.textContent);
    change(m, m.doc.getElementById("cst-org"), "Finance"); await settle();
    check("O2: ⭐ choosing Finance shows only Finance's story", names(m, ".cst-t") === "Fay L." &&
      m.doc.querySelector('.cst-cards [data-filter="all"] b').textContent === "1", names(m, ".cst-t"));
    change(m, m.doc.getElementById("cst-org"), "CPL Initiative"); await settle();
    click(m, '[data-open="ana"]'); await settle();
    const pick = m.doc.getElementById("cst-f-organization");
    check("O3: the story panel has an Organization field showing the story's own", !!pick && pick.value === "CPL Initiative" &&
      Array.from(pick.options).length === 5);
    change(m, pick, "Communications"); await wait(400); await settle();
    const b = lastBody(m, /cpl_stories\?id=eq\.1111/);
    check("O3: ⭐ a story's organization saves", b.organization === "Communications", JSON.stringify(b));
    check("O3: and changing it keeps a story's status (filing is bookkeeping)", /var META = \[[^\]]*"organization", "audiences"/.test(SRC));

    // ── A. the audiences ──
    const boxes = Array.from(m.doc.querySelectorAll(".cst-auds input[type=checkbox][data-aud]"));
    check("A1: the panel lists the eight audiences as labeled checkboxes", boxes.length === 8 &&
      boxes.every((x) => x.closest("label") && x.closest("label").textContent.trim().length > 3) &&
      boxes.filter((x) => x.checked).map((x) => x.getAttribute("data-aud")).join() === "prospective-cpl-students");
    change(m, m.doc.querySelector('[data-aud="high-school"]'), true);
    change(m, m.doc.querySelector('[data-aud="adult-ed-noncredit"]'), true);
    await wait(400); await settle();
    const a = lastBody(m, /cpl_stories\?id=eq\.1111/);
    check("A1: ⭐ audiences save as a list of several, in the list's order",
      Array.isArray(a.audiences) && a.audiences.join() === "prospective-cpl-students,adult-ed-noncredit,high-school", JSON.stringify(a.audiences));
    change(m, m.doc.querySelector('[data-aud="prospective-cpl-students"]'), false);
    await wait(400); await settle();
    check("A1: unticking one removes only that one", lastBody(m, /cpl_stories\?id=eq\.1111/).audiences.join() === "adult-ed-noncredit,high-school");
    const inp = m.doc.getElementById("cst-aud-new");
    inp.value = "Veterans and service members"; inp.dispatchEvent(new m.w.Event("input", { bubbles: true }));
    click(m, '[data-act="audadd"]'); await settle(); await wait(400); await settle();
    const post = writes(m, /cpl_story_audiences/), pb = post.length ? JSON.parse(post[0].body) : {};
    check("A2: ⭐ Add audience writes the new audience to the list (insert only)", post.length === 1 && post[0].method === "POST" &&
      pb.slug === "veterans-and-service-members" && pb.label === "Veterans and service members" && pb.sort === 90 && pb.added_by === "team phrase", JSON.stringify(pb));
    const nb = m.doc.querySelector('.cst-auds [data-aud="veterans-and-service-members"]');
    check("A2: ⭐ it appears in the picker, ticked for the open story, and the story saves with it", !!nb && nb.checked &&
      lastBody(m, /cpl_stories\?id=eq\.1111/).audiences.join() === "adult-ed-noncredit,high-school,veterans-and-service-members");
    inp.value = "high school"; m.doc.getElementById("cst-aud-new").value = "high school";
    click(m, '[data-act="audadd"]'); await settle();
    check("A3: a name already on the list is not added twice", writes(m, /cpl_story_audiences/).length === 1);
    click(m, '[data-act="close"]'); await settle();
    click(m, '[data-view="cards"]'); await settle();
    const gsel = m.doc.getElementById("cst-aud");
    check("A2: ⭐ the new audience is in the gallery's filter", !!gsel && Array.from(gsel.options).some((o) => o.value === "veterans-and-service-members"));
    change(m, gsel, "adult-ed-noncredit"); await settle();
    check("G3: ⭐ picking an audience in the gallery gives the view its address", m.M._address() === "cpl-stories/cards/adult-ed-noncredit" &&
      m.w.location.hash === "#cpl-stories/cards/adult-ed-noncredit", m.w.location.hash);
  }

  // ── G. the audience gallery from its address ──
  {
    const m = load("#cpl-stories/cards/adult-ed-noncredit");
    await m.M.activate(); await settle();
    check("G1: ⭐ #cpl-stories/cards/<audience> opens the Cards gallery on that audience",
      m.M._state.view === "cards" && m.M._state.aud === "adult-ed-noncredit" && m.doc.getElementById("cst-aud").value === "adult-ed-noncredit" &&
      m.M._address() === "cpl-stories/cards/adult-ed-noncredit");
    check("G2: ⭐ the gallery shows only the organization's stories tagged with it", names(m, ".cst-gallery") === "Ben T.", names(m, ".cst-gallery"));
    check("G2: a card names its audiences in words", /For: Adult ed \/ non-credit, General public/.test(m.doc.querySelector(".cst-gallery").textContent));
    change(m, m.doc.getElementById("cst-aud"), ""); await settle();
    check("G3: All audiences shows every story again, at #cpl-stories/cards", names(m, ".cst-gallery") === "Ana R.,Ben T." && m.M._address() === "cpl-stories/cards");
    change(m, m.doc.getElementById("cst-org"), "Finance");
    change(m, m.doc.getElementById("cst-aud"), "adult-ed-noncredit"); await settle();
    check("G2: the audience and the organization narrow together", names(m, ".cst-gallery") === "Fay L.", names(m, ".cst-gallery"));

    // ── V. a new visit forgets both ──
    m.w.history.replaceState(null, "", "#cpl-stories");
    await m.M.activate(); await settle();
    check("V1: ⭐ a new visit opens on CPL Initiative and every audience", m.M._state.org === "CPL Initiative" && m.M._state.aud === "" &&
      m.doc.getElementById("cst-org").value === "CPL Initiative" && names(m, ".cst-t") === "Ana R.,Ben T.", m.M._state.org + "|" + m.M._state.aud);
  }

  // ── M. before the migration applies ──
  {
    const m = load("#cpl-stories", { noCol: true });
    await m.M.activate(); await settle();
    check("M1: without the columns every story reads as CPL Initiative's", names(m, ".cst-t") === "Ana R.,Ben T.,Fay L.", names(m, ".cst-t"));
    click(m, '[data-open="ana"]'); await settle();
    check("M1: the panel shows neither field", !m.doc.getElementById("cst-f-organization") && !m.doc.querySelector(".cst-auds"));
    const p = m.M._payload(Object.assign({}, ROWS[0], { organization: "Finance", audiences: ["high-school"] }));
    check("M1: ⭐ and a save sends neither", !("organization" in p) && !("audiences" in p));
  }

  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "  — " + why)); if (ok) pass++; });
  console.log("\ncpl_stories_org_audience.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
