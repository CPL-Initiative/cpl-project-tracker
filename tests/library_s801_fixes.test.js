// Sam's Team Library fixes of 2026-12-12 (S801), after the Start flow on "Module 3.1 - Leads and Coordinators".
//
// Guards, each with the mutation that turns it red:
//   A. Items 1 and 2: every Open the draft, the Cards' and the In development list's, and the title, open the newest
//      draft, never the page a newer draft has passed. Red if newestDraft() puts r.url before the draft on the record,
//      or devItem goes back to r.url.
//   B. Item 7: the section shows one Open the draft, a button, and no link to the draft in a sentence. Red if
//      regenWords or redraftProgress carry their own open again.
//   C. Item 3: Open marks the root lib-hasbar, the List shrinks while a section is open (the CSS rule), and the page
//      scrolls to the section. Red if the .lib-hasbar .libl-wrap rule or showBar()'s scrollIntoView goes.
//   D. Item 4: an open draft has an address, #library/piece/<id>/draft, written to the page and copied by Copy link,
//      and a fresh visit to that address opens the newest draft. Red if openArrival drops arriveDraft, or the draft
//      opens in a new tab again.
//   E. Item 5: the keyword chips list each distinct keyword other pieces use (not this piece's own), the most used
//      first, and a press adds one. Red if kwPickHtml() is emptied or the data-kwpick handler goes.
//   F. Item 12: the keyword box takes a whole list, split on commas. Red if maxlength drops back to 80.
//   G. Item 14: Seen by offers All Colleges once the S801 migration has applied (a row carries template_use), and
//      not before. Red if all_colleges leaves SEEN_ORDER, or the s801Ready() gate goes.
//   H. Item 8: the draft view stamps the accessibility line at the foot of the draft from the Library's check.
//      Red if fillDraftFrame stops calling withCertLine.
//   I. Items 6, 9, 10, 11, 15: the KB fields explain themselves; Made by is its own field and Start saves it; Group
//      is labeled Group and Start saves it; Template asks what it is for and saves it; a piece Claude drafts on its
//      card shows no Link to the file box.
//
// Run: node tests/library_s801_fixes.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const PUBV = "11111111-1111-1111-1111-111111111111", DEV = "22222222-2222-2222-2222-222222222222", NEW = "33333333-3333-3333-3333-333333333333";
const D_OLD = "aaaaaaaa-0000-0000-0000-000000000001", D_NEW = "aaaaaaaa-0000-0000-0000-000000000002", D_DEV = "aaaaaaaa-0000-0000-0000-000000000003";
const P = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
function rows(migrated) {
  const extra = migrated ? { template_use: null } : {};
  return [
    // Module 3.1 as Sam left it: Version 1 published to the Internal Library, then a new version drafted (Draft 2).
    Object.assign({ id: PUBV, slug: "module-3-1-leads-and-coordinators", title: "Module 3.1 - Leads and Coordinators", kind: "visual", status: "draft",
      url: P + "module-3-1-leads-and-coordinators/", home: "web", version: "1", seen_by: "team", public_listed: false, publish_target: null,
      project: "CPL Training Modules", public_topics: ["CPL coordinator", "MAP roles"], sources: [], versions: [], made_on: "2026-12-12", updated_at: "2026-12-12T18:00:00Z",
      regen: { requested_at: "2026-12-12T17:00:00Z", requested_by: "Sam", publish: "show", ready_at: "2026-12-12T17:05:00Z", draft_id: D_NEW,
        earlier: [{ draft_id: D_OLD, ready_at: "2026-12-12T16:00:00Z" }] } }, extra),
    // A piece in development (a brief and a draft status) with a page and a newer draft.
    Object.assign({ id: DEV, slug: "module-3-2", title: "Module 3.2 - Faculty", kind: "visual", status: "draft", brief: { say: "Faculty roles" },
      url: P + "module-3-2/", home: "web", version: "1", seen_by: "team", public_listed: false, publish_target: null, public_topics: ["map roles", "Faculty"],
      sources: [], versions: [], made_on: "2026-12-11", updated_at: "2026-12-11T18:00:00Z",
      regen: { requested_at: "2026-12-11T17:00:00Z", requested_by: "Sam", publish: "show", ready_at: "2026-12-11T17:05:00Z", draft_id: D_DEV } }, extra),
    // A new piece Claude drafts on its card: Requested, no page yet.
    Object.assign({ id: NEW, slug: "module-3-3", title: "Module 3.3 - Students", kind: "visual", status: "requested", brief: { say: "Student roles" },
      url: null, home: "not_filed", seen_by: "team", public_listed: false, publish_target: null, public_topics: ["Veterans", "MAP roles"],
      sources: [], versions: [], made_on: null, updated_at: "2026-12-10T18:00:00Z", regen: null }, extra)
  ];
}

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }

function load(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, calls = [], copied = [], scrolled = [], opened = [], reporters = {};
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () { scrolled.push(this.id || this.tagName); };
  w.open = function (u) { opened.push(u); return null; };
  Object.defineProperty(w.navigator, "clipboard", { configurable: true, value: { writeText: function (t) { copied.push(t); return Promise.resolve(); } } });
  w.CPL_SESSION = { viewAddress: function (tab, fn) { reporters[tab] = fn; } };
  w.CPL_TABS = { current: function () { return "library"; } };
  const data = rows(!!opts.migrated);
  w.fetch = function (url, init) {
    url = String(url);
    calls.push({ url: url, method: (init && init.method) || "GET", body: init && init.body ? JSON.parse(init.body) : null });
    if (init && init.method && init.method !== "GET") return response(200, [{}]);
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_drafts/.test(url)) {
      const id = (/id=eq\.([0-9a-f-]+)/.exec(url) || [])[1];
      return response(200, [{ html: "<!doctype html><html lang=\"en\"><head><title>D</title></head><body><main>draft " + id + "</main></body></html>", slug: "s", library_id: null }]);
    }
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|\/rpc\//.test(url)) return response(200, []);
    if (/map_colleges/.test(url)) return response(200, []);
    return response(200, data);
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, calls, copied, scrolled, opened, reporters, M: w.CPL_LIBRARY };
}
const rowOf = (m, title) => Array.prototype.filter.call(m.doc.querySelectorAll("#lib-list tbody tr"), (tr) => tr.textContent.indexOf(title) >= 0)[0];
const draftReads = (m) => m.calls.filter((c) => /cpl_library_drafts/.test(c.url)).map((c) => (/id=eq\.([0-9a-f-]+)/.exec(c.url) || [])[1]);

(async function () {
  // ── A, B, C, D, H: the newest draft, one button, the section in view, its address, the line ──
  {
    const m = load("#library");
    await m.M.activate(); await settle();
    const r = m.M._state.rows.filter((x) => x.id === PUBV)[0];
    check("A: ⭐ the newest draft of a published piece with a new version is the draft on the record, never the page",
      JSON.stringify(m.M._newestDraft(r)) === JSON.stringify({ draft: D_NEW }), JSON.stringify(m.M._newestDraft(r)));

    // The title opens the newest draft (item 2).
    const tb = rowOf(m, "Module 3.1").querySelector("td b.libl-tplain button[data-titleopen]");
    check("A: ⭐ the List's title is a control", !!tb);
    click(m.w, tb); await settle(); await settle();
    check("A: ⭐ the title opens the newest draft (Draft 2), never Version 1's page", draftReads(m).slice(-1)[0] === D_NEW && m.opened.length === 0, JSON.stringify(draftReads(m)));
    const frame = m.doc.getElementById("lib-draftframe");
    check("D: ⭐ the draft opens in the section on this page, in its sandbox", !!frame && !/allow-same-origin/.test(frame.getAttribute("sandbox")) && /draft aaaaaaaa-0000-0000-0000-000000000002/.test(frame.srcdoc));
    check("D: ⭐ the draft has an address, #library/piece/<id>/draft", m.w.location.hash === "#library/piece/" + PUBV + "/draft", m.w.location.hash);
    check("D: the tab reports that address for a sign-in link", m.reporters.library && m.reporters.library() === "library/piece/" + PUBV + "/draft");
    click(m.w, m.doc.querySelector("#lib-draftsec [data-barcopy]")); await settle();
    check("D: ⭐ Copy link copies the draft's address", m.copied[0] === "https://example.org/cpl-project-tracker/#library/piece/" + PUBV + "/draft", JSON.stringify(m.copied));
    check("C: ⭐ the page scrolls to the draft's section under the list", m.scrolled.indexOf("lib-draftsec") >= 0, JSON.stringify(m.scrolled));
    check("C: ⭐ the root is marked while a section is open", m.doc.getElementById("library-root").classList.contains("lib-hasbar"));
    const css = (m.doc.getElementById("lib-css") || {}).textContent || "";
    check("C: ⭐ and the List shrinks to a short window that scrolls inside itself",
      /#library-root\.lib-hasbar \.libl-wrap,#library-root\.lib-hasbar \.libl-split > \.libl-wrap\{max-height:min\(40vh,380px\)!important;[^}]*overflow-y:auto;\}/.test(css));

    // Details from the draft view, then the one Open the draft (item 7) opens the newest again (item 1).
    click(m.w, m.doc.querySelector('#lib-draftsec [data-barmode="view"]')); await settle();
    check("D: leaving the draft view puts the address back", m.w.location.hash === "#library", m.w.location.hash);
    const bar = m.doc.getElementById("lib-bar");
    const opens = bar.querySelectorAll("[data-draftopen], a.lib-opendraft");
    check("B: ⭐ the section shows one Open the draft, a button", opens.length === 1 && opens[0].tagName === "BUTTON" && opens[0].classList.contains("lib-opendraft"), opens.length);
    check("B: ⭐ and no link to a draft in a sentence", !bar.querySelector("p a[href*='claude.ai'], dd [data-draftopen], .lib-job [data-draftopen]"));
    check("A: ⭐ that button names the newest draft", opens[0].getAttribute("data-draftopen") === D_NEW);
    check("A: Open full page says it opens the published page while a newer draft waits", /Open the published page/.test((bar.querySelector("[data-barfull]") || {}).textContent || ""));
    const n0 = draftReads(m).length;
    click(m.w, opens[0]); await settle(); await settle();
    check("A: ⭐ Open the draft opens Draft 2 (read once this visit)", m.doc.getElementById("lib-draftframe") && draftReads(m).length === n0 && m.M._state.bar.draft === D_NEW);

    // H: the accessibility line at the foot of the draft, from the Library's check.
    m.M._state.draftView[D_NEW].check = { fix: [], pass: ["headings in order"] }; m.M.render();
    const f2 = m.doc.getElementById("lib-draftframe");
    check("H: ⭐ the draft shows the accessibility line at its foot: the standard, the date, what was checked",
      /<!-- cpl-library-check:[\s\S]*Accessibility: WCAG 2\.1 AA, checked [A-Z][a-z]{2} \d{1,2}, \d{4} in the Team Library: color contrast[\s\S]*<!-- \/cpl-library-check -->/.test(f2.srcdoc) &&
      f2.srcdoc.indexOf("cpl-check-line") < f2.srcdoc.indexOf("</body>"));
    check("H: a draft with something to fix says Not yet certified", /^Accessibility: Not yet certified\. .*found 2 things to fix against WCAG 2\.1 AA\.$/.test(m.M._certLine({ fix: ["a", "b"], pass: [] }, new Date(2026, 11, 12))));
    check("H: a page the check run stamped keeps its own line", m.M._withCertLine("<body><!-- cpl-library-check: x -->L<!-- /cpl-library-check --></body>", { fix: [], pass: [] }) === "<body><!-- cpl-library-check: x -->L<!-- /cpl-library-check --></body>");

    // The Cards: the card's Open the draft and the In development list's open the newest draft too (item 1).
    click(m.w, m.doc.querySelector("[data-barclose]")); await settle();
    m.w.location.hash = "#library/cards"; m.M._state.view = "cards"; m.M.render(); await settle();
    const devBtn = m.doc.querySelector('.lib-devitem [data-draftopen]');
    check("A: ⭐ the In development list opens the newest draft, never the page", !!devBtn && devBtn.getAttribute("data-draftopen") === D_DEV &&
      !Array.prototype.some.call(m.doc.querySelectorAll(".lib-devitem a"), (a) => /Open the draft/.test(a.textContent) && a.getAttribute("href") === P + "module-3-2/"));
    const cardBtn = m.doc.querySelector('#lib-register [data-draftopen="' + D_NEW + '"]');
    check("A: ⭐ the card's Open the draft names Draft 2", !!cardBtn && !m.doc.querySelector('[data-draftopen="' + D_OLD + '"]'));
    const ct = m.doc.querySelector('#lib-register [data-titleopen="' + PUBV + '"]');
    check("A: the card's title opens it too", !!ct);
  }
  // ── D: a fresh visit to the draft's address ──
  {
    const m = load("#library/piece/" + PUBV + "/draft");
    await m.M.activate(); await settle(); await settle();
    check("D: ⭐ #library/piece/<id>/draft opens that piece's newest draft in the section", m.M._state.bar && m.M._state.bar.mode === "draft" &&
      m.M._state.bar.draft === D_NEW && draftReads(m).indexOf(D_NEW) >= 0 && !!m.doc.getElementById("lib-draftframe"), JSON.stringify(m.M._state.bar));
    const m2 = load("#library/piece/" + PUBV);
    await m2.M.activate(); await settle();
    check("D: the piece's own address still opens its Details", m2.M._state.bar && m2.M._state.bar.mode === "view");
  }
  // ── E, F, G, I: Details ──
  {
    const m = load("#library", { migrated: true });
    await m.M.activate(); await settle();
    click(m.w, rowOf(m, "Module 3.1").querySelector('[data-baropen="' + PUBV + '"]')); await settle();
    const picks = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwpick [data-kwpick]"), (b) => b.getAttribute("data-kwpick"));
    check("E: ⭐ the chips list each keyword other pieces use, once, the most used first, leaving out this piece's own",
      JSON.stringify(picks) === JSON.stringify(["Faculty", "Veterans"]), JSON.stringify(picks));
    click(m.w, m.doc.querySelector('[data-kwpick="Veterans"]')); await settle();
    const now = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwlist li span"), (x) => x.textContent);
    check("E: ⭐ a press adds it, and its chip leaves the list", now.indexOf("Veterans") >= 0 && !m.doc.querySelector('[data-kwpick="Veterans"]'), JSON.stringify(now));
    check("E: and Save shows, since the keywords changed", !m.doc.getElementById("le-dirty").hidden);
    const kw = m.doc.getElementById("le-kwadd");
    check("F: ⭐ the keyword box takes twelve keywords of 200 characters with their commas", +kw.getAttribute("maxlength") === 2424 && m.M._kwBoxMax() === 2424, kw.getAttribute("maxlength"));
    kw.value = "Lead faculty, " + "x".repeat(120) + "; CPL coordinator";
    kw.dispatchEvent(new m.w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const now2 = Array.prototype.map.call(m.doc.querySelectorAll("#le-kwlist li span"), (x) => x.textContent);
    check("F: ⭐ a list typed with commas adds each keyword, a long one whole, and none twice", now2.indexOf("Lead faculty") >= 0 && now2.indexOf("x".repeat(120)) >= 0 &&
      now2.filter((x) => x === "CPL coordinator").length === 1, JSON.stringify(now2));
    const seen = Array.prototype.map.call(m.doc.querySelectorAll("#le-seen option"), (o) => o.textContent);
    check("G: ⭐ Seen by offers All Colleges once the migration has applied", seen.indexOf("All Colleges") >= 0, JSON.stringify(seen));
    check("I: ⭐ Made by is its own field, beside Made for", !!m.doc.getElementById("le-madeby") && !!m.doc.getElementById("le-forkind"));
    // Group reads Part of a set of documents in Details since the Team Library mock (Sam, 2026-12-13).
    check("I: ⭐ the group field reads Part of a set of documents and offers the sets in use (its list, not a paragraph naming them)", /^Part of a set of documents:$/.test(m.doc.querySelector('label[for="le-project"]').textContent) &&
      !!m.doc.querySelector('#lib-projects option[value="CPL Training Modules"]') && m.doc.getElementById("le-project").getAttribute("list") === "lib-projects");
    // The KB choice left the Details form (Sam, 2026-12-13); Start and the Cards' Edit keep their own.
    check("I: ⭐ the Details form carries no KB choice", !m.doc.getElementById("le-knowledge") && !m.doc.getElementById("le-kbnote"));
  }
  {
    const m = load("#library", { migrated: true });
    await m.M.activate(); await settle();
    // Template needs the publishing model's tables, which this harness answers; tick it and say what it is for.
    m.M._state.checks = {}; m.M.render();
    click(m.w, rowOf(m, "Module 3.2").querySelector('[data-baropen="' + DEV + '"]')); await settle();
    const tb = m.doc.getElementById("le-template"), tw = m.doc.getElementById("le-tpluse-w");
    check("I: Template starts unticked, its use hidden", !!tb && !tb.checked && !!tw && tw.hidden);
    tb.checked = true; tb.dispatchEvent(new m.w.Event("change", { bubbles: true }));
    check("I: ⭐ ticking Template asks what it is a template for", !tw.hidden && !!m.doc.getElementById("le-tpluse"));
    m.doc.getElementById("le-tpluse").value = "CPL training modules";
    m.doc.getElementById("le-madeby").value = "Kristen, MAP team";
    m.doc.querySelector('form.lib-detform').dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true }));
    await settle();
    const patch = m.calls.filter((c) => c.method === "PATCH" && /id=eq\./.test(c.url)).pop();
    check("I: ⭐ Save sends the template, its use and Made by", !!patch && patch.body.template === true && patch.body.template_use === "CPL training modules" &&
      patch.body.made_by === "Kristen, MAP team" && !("url" in patch.body), JSON.stringify(patch && patch.body));
    // Item 15: a piece Claude drafts on its card shows no Link to the file box.
    click(m.w, rowOf(m, "Module 3.3").querySelector('[data-baropen="' + NEW + '"]')); await settle();
    check("I: ⭐ a piece Claude drafts on its card shows no Link to the file box", !m.doc.getElementById("le-url") && !!m.doc.querySelector('form.lib-detform[data-editform="' + NEW + '"]'));
  }
  {
    const m = load("#library");
    await m.M.activate(); await settle();
    click(m.w, rowOf(m, "Module 3.1").querySelector('[data-baropen="' + PUBV + '"]')); await settle();
    const seen = Array.prototype.map.call(m.doc.querySelectorAll("#le-seen option"), (o) => o.textContent);
    check("G: ⭐ before the migration, All Colleges is not offered (the table would refuse it)", seen.indexOf("All Colleges") < 0 && seen.length === 4, JSON.stringify(seen));
    check("I: before the migration, Template asks no use (the column is not there)", !m.doc.getElementById("le-tpluse"));
  }
  // ── I: Made by, the Group and Seen by are set in the new piece's sidebar (Sam, 2026-12-15, the sidebar mock), and
  //    Make the draft saves them on the record ──
  {
    const m = load("#library", { migrated: true });
    await m.M.activate(); await settle();
    m.M._state.rows.push({ id: "n34", slug: "module-3-4-coordinators", title: "Module 3.4 - Coordinators", kind: "visual", status: "requested",
      seen_by: "team", home: "not_filed", url: null, brief: { say: "A training module on the coordinator's role.", requested_by: "Sam" }, sources: [], versions: [] });
    m.M._state.bar = { id: "n34", mode: "view" }; m.M.render();
    const d = m.doc;
    check("I: ⭐ the sidebar's audience box reads Seen by, and offers All Colleges", /^Seen by$/.test((d.querySelector('label[for="sb-seen"]') || {}).textContent || "") &&
      Array.prototype.some.call(d.querySelectorAll("#sb-seen option"), (o) => o.value === "all_colleges"));
    check("I: Start itself asks no Seen by, Made by or Group", !d.getElementById("ls-seen") && !d.getElementById("ls-madeby") && !d.getElementById("ls-project"));
    d.getElementById("sb-madeby").value = "Kristen";
    d.getElementById("sb-project").value = "CPL Training Modules";
    d.getElementById("sb-seen").value = "all_colleges";
    const yes = d.getElementById("dn-pubyes-n34"); if (yes) yes.checked = true;
    const by = d.getElementById("dn-by-n34"); if (by) by.value = "Sam";
    d.querySelector('[data-draftnowform="n34"]').dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true })); await settle();
    const patch = m.calls.filter((c) => c.method === "PATCH" && /cpl_library\?id=eq\.n34/.test(c.url)).pop();
    check("I: ⭐ Make the draft saves Made by, the Group and All Colleges", !!patch && patch.body.made_by === "Kristen" && patch.body.project === "CPL Training Modules" && patch.body.seen_by === "all_colleges",
      JSON.stringify(patch && patch.body));
  }

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + name + (ok || why === undefined ? "" : "  -- " + why)); if (!ok) fail++; }
  console.log("library_s801_fixes.test.js: " + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
