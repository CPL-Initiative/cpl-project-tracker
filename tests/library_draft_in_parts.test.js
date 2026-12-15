// A new Library piece drafts whole, however long, a part at a time (Sam, 2026-12-10: "i want short or long pieces to
// draft whole, so as long as we have the progress bar showing how long it might take").
//
// Sam pressed Make the draft twice on The New Exhibit Module Training Guide and read "The model's JSON did not parse."
// The function's log showed both tries spent all 16,000 output tokens: the page was longer than one answer can write,
// and one call must answer inside the edge window. The card now asks the function for a plan, then each section in
// its own call, then sends the plan and the parts back to be assembled, checked and stored.
//
// Guards:
//   A. new_page.mjs: the plan and each part are checked (the hero, the section ids, one <section> per part carrying
//      its id), and the assembled <main> passes the same allowlist; a page longer than the old 60,000-character cap
//      passes, since the cap is now the page's, not one answer's;
//   B. the function routes step plan, part and assemble, re-checks the plan and every part the card sends back, stores
//      only at assembly through the same storeNew path, and caches the shared part of each call;
//   C. the card: plan, then every part in order, then assemble; the bar names the step, counts the parts and says the
//      time left; the draft is ready at the end;
//   D. a part that fails stops the run, says why and offers Try again; the bar goes away;
//   E. a draft that comes back in one answer on the plan call still finishes there;
//   F. the function's handler, run under Node: a new piece built on an earlier draft answers step plan with a plan.
//
// Run: node tests/library_draft_in_parts.test.js
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SRC = fs.readFileSync("library.js", "utf8");
const FN = fs.readFileSync("chatbox/supabase/functions/library-revise-draft/index.ts", "utf8");

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));

const HERO = '<div class="hero"><div class="hero-in"><div class="eyebrow">Guide</div><h1>The New Exhibit Module</h1><p class="sub">Training</p>' +
  '<div class="title-accent" aria-hidden="true"></div><p class="lede">How to add an exhibit.</p></div></div>';
const PLAN = { title: "The New Exhibit Module Training Guide", description: "How to use the exhibit module.", published: "Draft 1, December 10, 2026",
  summary: "Covers the module.", hero: HERO,
  sections: [{ id: "h-open", heading: "Open the module", covers: "Where it is" }, { id: "h-add", heading: "Add an exhibit", covers: "The steps" },
    { id: "h-review", heading: "Review and submit", covers: "Checks" }] };
const part = (s, body) => '<section aria-labelledby="' + s.id + '"><h2 id="' + s.id + '">' + s.heading + "</h2>" + (body || "<p>Text.</p>") + "</section>";

function rec(over) {
  return Object.assign({ id: "55555555-5555-5555-5555-555555555555", slug: "new-exhibit-module-training-guide", title: "The New Exhibit Module Training Guide",
    kind: "visual", status: "requested", url: null, home: "not_filed", public_listed: false, version: null, seen_by: "team",
    brief: { say: "A training guide for the new exhibit module." }, refresh_note: null, sources: [], versions: [], updated_at: "2026-12-10T16:00:00Z",
    regen: { requested_at: "2026-12-10T16:00:00Z", requested_by: "Sam", publish: "show" } }, over || {});
}

function load(rows, onDraft) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/#library/cards", runScripts: "dangerously" });
  const w = dom.window, posts = [];
  w.localStorage.setItem("cpl_team_pass", "open-sesame");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.fetch = function (url, init) {
    url = String(url);
    if (/library-revise-draft/.test(url)) { const b = JSON.parse((init && init.body) || "{}"); posts.push(b); return onDraft(b); }
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    return response(200, rows);
  };
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, posts, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}

(async function () {
  // ── A. new_page.mjs ───────────────────────────────────────────────────────
  const N = await import(path.resolve("chatbox/supabase/functions/library-revise-draft/new_page.mjs"));
  const p = N.parsePlan("Here it is: " + JSON.stringify(PLAN));
  check("A: a plan with a hero and sections parses", !p.error && p.plan.sections.length === 3 && p.plan.hero === HERO, JSON.stringify(p).slice(0, 200));
  check("A: a plan with no hero is refused", !!N.checkPlan(Object.assign({}, PLAN, { hero: "<div>x</div>" })).error);
  check("A: a plan with no sections is refused", !!N.checkPlan(Object.assign({}, PLAN, { sections: [] })).error);
  check("A: a repeated or badly formed section id is refused",
    !!N.checkPlan(Object.assign({}, PLAN, { sections: [PLAN.sections[0], PLAN.sections[0]] })).error &&
    !!N.checkPlan(Object.assign({}, PLAN, { sections: [{ id: "Open Module", heading: "x" }] })).error);
  check("A: more than MAX_SECTIONS sections is refused",
    !!N.checkPlan(Object.assign({}, PLAN, { sections: Array.from({ length: N.MAX_SECTIONS + 1 }, (_, i) => ({ id: "h-s" + i, heading: "S" + i })) })).error);
  check("A: a cut-off plan is refused, never stored", !!N.parsePlan('{"title":"x","hero":"<div').error && !!N.parsePlan('{"title":"x","sections":[{"id":"h-a"}' + "}").error);
  const s0 = PLAN.sections[0];
  check("A: a part is one <section> carrying its own id", !N.parsePart(JSON.stringify({ html: part(s0) }), s0).error);
  check("A: a part with another section's id is refused", !!N.checkPart(part(PLAN.sections[1]), s0).error);
  check("A: a part that is not one <section> is refused", !!N.checkPart("<p>x</p>", s0).error && !!N.checkPart(part(s0) + "<p>after</p>", s0).error);
  const main = N.assembleMain(p.plan, PLAN.sections.map((s) => part(s)));
  check("A: ⭐ the assembled <main> passes the same allowlist as a one-answer page", N.mainProblems(main).length === 0, N.mainProblems(main).join("; "));
  const long = N.assembleMain(p.plan, PLAN.sections.map((s) => part(s, "<p>" + "Words of the guide. ".repeat(4000) + "</p>")));
  check("A: ⭐ a page longer than the old 60,000-character cap passes", long.length > 200000 && N.mainProblems(long).length === 0, String(long.length));
  check("A: the allowlist reads the hero too, past checkPlan's outer <div class=\"hero\"> (COBIx on #4523)",
    N.mainProblems(N.assembleMain(Object.assign({}, p.plan, { hero: '<div class="hero"><img src="x" onerror="y"></div>' }), [part(s0)])).length > 0 &&
    !N.checkPlan(Object.assign({}, PLAN, { hero: '<div class="hero"><img src="x" onerror="y"></div>' })).error);
  check("A: a part smuggling a tag outside the list fails at assembly",
    N.mainProblems(N.assembleMain(p.plan, [part(s0, '<img src="x" onerror="y">')])).length > 0);

  // ── B. the function ───────────────────────────────────────────────────────
  check("B: the function routes step plan, part and assemble for a new piece",
    /if \(step\) return draftStep\(step, body, ctx,/.test(FN) && /step === "plan"/.test(FN) && /step === "part"/.test(FN) && /step === "assemble"/.test(FN));
  check("B: ⭐ the plan and every part the card sends back are checked again before anything is stored",
    /const c = checkPlan\(body\?\.plan\);/.test(FN) && /const one = checkPart\(parts\[k\], plan\.sections\[k\]\);/.test(FN) &&
    /parts\.length !== plan\.sections\.length/.test(FN));
  check("B: assembly stores through the same storeNew path as a one-answer draft (small counts, allowlist, frame, pictures)",
    /return storeNew\(r, g, brief, pasted, linked, google, by, cred, ctx, ans, \{ parts: kept\.length \}, null\);/.test(FN) &&
    /async function storeNew\([\s\S]*suppressInHtml\(\(ans as any\)\.main\)[\s\S]*buildNewPage\(starter, r\.slug, ans\)[\s\S]*frameKept\(starter, built\.html\)/.test(FN));
  check("B: the plan and part steps store nothing", (() => {
    const a = FN.indexOf("async function draftStep"), b = FN.indexOf('if (step === "assemble")');
    return a > 0 && b > a && FN.slice(a, b).indexOf("cpl_library_drafts") < 0 && FN.slice(a, b).indexOf("PATCH") < 0;
  })());
  check("B: the shared part of each call (starter, brief, documents, pictures) is cached",
    /cache_control: \{ type: "ephemeral" \}/.test(FN) && /stepContent\(ctx\.ask, ctx\.pictures,/.test(FN));
  check("B: the draft record says it was drafted in parts", /drafted_in_parts: stepped\.parts/.test(FN));
  // COBIx on #4523 (ac34dd78): an edit meant for storeNew's reply landed on the revision path's reply inside Deno.serve,
  // naming usage and stepped where neither exists; the Node tests never compile index.ts, so the scope is checked here.
  {
    const a0 = FN.indexOf("Deno.serve(async (req) => {"), a1 = FN.indexOf("\n});\n", a0);
    const handler = a0 >= 0 && a1 > a0 ? FN.slice(a0, a1) : "";
    check("B: ⭐ the request handler names no storeNew or askModel local (stepped, or usage as a bare name)",
      !!handler && !/\bstepped\b/.test(handler) && !/[{,]\s*usage\s*[,}]/.test(handler) && /usage: out\?\.usage \|\| null \}\);/.test(handler), handler.slice(-300));
    const sn = FN.slice(FN.indexOf("async function storeNew("));
    check("B: storeNew's reply carries its own usage and the part count", /model: MODEL, usage, parts: stepped \? stepped\.parts : undefined \}\);/.test(sn));
  }

  // ── C. the card ───────────────────────────────────────────────────────────
  {
    const held = [];
    const m = load([rec()], (b) => {
      if (b.step === "plan") return response(200, { step: "plan", plan: PLAN });
      if (b.step === "part") return new Promise((res) => held.push(() => res(response(200, { step: "part", index: b.index, html: part(PLAN.sections[b.index]) }))));
      if (b.step === "assemble") return response(200, { draft_id: "66666666-6666-6666-6666-666666666666", summary: "Covers the module.", new_piece: true, parts: 3 });
      return response(400, { error: "no step" });
    });
    await m.M.activate(); await settle();
    const done = m.M._draftNow(rec().id, "Sam");
    await settle();
    const bar = () => m.w.document.querySelector('[data-job="redraft"]');
    const txt = () => (bar() ? bar().textContent : "");
    check("C: the card asks for the plan first, with the record and the name", m.posts[0] && m.posts[0].step === "plan" && m.posts[0].id === rec().id && m.posts[0].by === "Sam",
      JSON.stringify(m.posts[0]));
    check("C: ⭐ the bar shows Writing part 1 of 3, with the time left", /Writing part 1 of 3/.test(txt()) && /(minute|minutes) left/.test(txt()), txt());
    const pb = bar() && bar().querySelector('[role="progressbar"]');
    check("C: the bar is a progressbar with its value and a label that names the step",
      !!pb && Number(pb.getAttribute("aria-valuenow")) > 0 && /Writing part 1 of 3/.test(pb.getAttribute("aria-label")));
    const v1 = pb ? Number(pb.getAttribute("aria-valuenow")) : 0;
    held.shift()(); await settle(); await settle();
    check("C: after part 1 the bar moves on to part 2 of 3", /Writing part 2 of 3/.test(txt()), txt());
    const pb2 = bar() && bar().querySelector('[role="progressbar"]');
    check("C: and its value grows", !!pb2 && Number(pb2.getAttribute("aria-valuenow")) > v1);
    check("C: each part call sends the plan and its index", m.posts[1].step === "part" && m.posts[1].index === 0 && m.posts[2].index === 1 &&
      JSON.stringify(m.posts[1].plan) === JSON.stringify(PLAN));
    held.shift()(); await settle(); await settle();
    held.shift()(); await done; await settle();
    const asm = m.posts[m.posts.length - 1];
    check("C: ⭐ the last call assembles: the plan and the three parts, in order",
      asm.step === "assemble" && asm.parts.length === 3 && asm.parts[2] === part(PLAN.sections[2]), JSON.stringify(asm).slice(0, 200));
    check("C: the draft is ready at the end, and the bar of steps is gone", /The draft is ready/.test(m.root.textContent) && !/Writing part/.test(m.root.textContent));
    check("C: the time left counts from the parts written, a minute each until one is", (() => {
      const left = m.M._draftSecondsLeft;
      return left({ phase: "part", total: 4, done: 0, partMs: [] }) === 255 && left({ phase: "part", total: 4, done: 2, partMs: [30000, 50000] }) === 95 &&
        left({ phase: "plan", total: 0, done: 0, partMs: [] }) === null;
    })());
  }

  // ── D. a part that fails ──────────────────────────────────────────────────
  {
    const m = load([rec()], (b) => {
      if (b.step === "plan") return response(200, { step: "plan", plan: PLAN });
      if (b.step === "part" && b.index === 1) return response(502, { error: "The part is not one <section>. Try again." });
      if (b.step === "part") return response(200, { step: "part", index: b.index, html: part(PLAN.sections[b.index]) });
      return response(200, { draft_id: "x" });
    });
    await m.M.activate(); await settle();
    await m.M._draftNow(rec().id, "Sam"); await settle();
    check("D: ⭐ a failed part stops the run, says why and offers Try again", /The part is not one <section>/.test(m.root.textContent) &&
      !m.posts.some((b) => b.step === "assemble") && !m.posts.some((b) => b.step === "part" && b.index === 2));
    check("D: and the bar of steps is gone", !/Writing part/.test(m.root.textContent));
  }

  // ── E. one answer, on the plan call ──────────────────────────────────────
  {
    const m = load([rec()], () => response(200, { draft_id: "77777777-7777-7777-7777-777777777777", summary: "Built on the earlier draft.", new_piece: true }));
    await m.M.activate(); await settle();
    await m.M._draftNow(rec().id, "Sam"); await settle();
    check("E: a draft that comes back on the plan call finishes there", m.posts.length === 1 && /The draft is ready: Built on the earlier draft/.test(m.root.textContent));
  }

  // ── F. the function's own handler: a new piece built on an earlier draft drafts in parts ──
  // COBIx on #4523 (2026-12-10, The New Exhibit Module Training Guide): a new piece whose request named an earlier
  // draft (regen.based_on_draft) ignored the card's step and went down the edit path, where the whole guide as one edit
  // was "too long" and the model's description meta read as a frozen piece. The handler runs here under Node, with
  // TypeScript's types stripped and Deno, the database, Pages and the model stubbed: step plan must come back a plan.
  // Node 20 (CI's setup-node) has no module.stripTypeScriptTypes, so there the same three checks read the handler's
  // source instead: every new piece goes to draftNew before the edit path reads an earlier draft.
  if (typeof require("module").stripTypeScriptTypes !== "function") {
    const a0 = FN.indexOf("Deno.serve(async (req) => {"), a1 = FN.indexOf("\n});\n", a0);
    const handler = a0 >= 0 && a1 > a0 ? FN.slice(a0, a1) : "";
    const route = handler.indexOf("if (isNew) return draftNew("), edit = handler.indexOf("cpl_library_drafts?id=eq.${baseDraft}");
    console.log("note F: Node " + process.version + " cannot strip TypeScript; F reads the handler's source");
    check("F: ⭐ a new piece built on an earlier draft answers step plan with a plan, not an edits answer (COBIx on #4523)", route > 0 && edit > route);
    check("F: it asks the model for a plan from the starter, never for edits to the earlier draft", !/if \(isNew && !baseDraft\) return draftNew\(/.test(handler));
    check("F2: ⭐ the earlier draft goes to the model as the draft in hand (S819), and a draft that cannot be read stops the request",
      /hand = draftInHand\(rows\[0\] && rows\[0\]\.html\);/.test(FN) && /if \(!hand\) return reply\(409,/.test(FN) && /hand \? "\\n" \+ draftInHandAsk\(hand, r\.refresh_note, g\.requested_by\)/.test(FN));
    check("F: the plan step stores nothing", /if \(step\) return draftStep\(step, body, ctx,/.test(FN));
  } else {
    const os = require("os");
    const { pathToFileURL } = require("url");
    const dir = path.resolve("chatbox/supabase/functions/library-revise-draft");
    const js = require("module").stripTypeScriptTypes(FN)
      .replace(/from "\.\/([a-z_]+\.mjs)"/g, (_, f) => 'from "' + pathToFileURL(path.join(dir, f)).href + '"');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "library-revise-draft-"));
    const file = path.join(tmp, "index.mjs");
    fs.writeFileSync(file, js);
    let handler = null;
    const env = { SUPABASE_ANON_KEY: "anon-key", ANTHROPIC_API_KEY: "test" };
    globalThis.Deno = { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } };
    const N = await import(path.resolve(dir, "new_page.mjs"));
    const starter = fs.readFileSync("library/" + N.STARTER_SLUG + "/index.html", "utf8");
    const BASE = "66666666-6666-6666-6666-666666666666";
    const row = rec({ refresh_note: "Place the pictures in the guide.",
      regen: { requested_at: "2026-12-10T18:20:00Z", requested_by: "Sam", publish: "show", based_on_draft: BASE, earlier: [{ draft_id: BASE }] } });
    const seen = [], systems = [], asks = [];
    const FIG = '<figure class="shot"><a href="img/3.webp" target="_blank" rel="noopener"><img src="img/3.webp" alt="MAP Main Menu with Settings &amp; Users boxed in red" width="900" height="500" loading="lazy"></a></figure>';
    let draftHtml = starter.replace(/<main\b[^>]*>/i, (m) => m + '<nav class="cpl-contents" aria-labelledby="cpl-contents-h"><h2 id="cpl-contents-h">Contents</h2><ul class="cpl-contents-list"><li><a href="#h-a">A</a></li></ul></nav>\n<section aria-labelledby="h-kept"><h2 id="h-kept">Words the team wrote</h2><p>Six thousand words stand in here.</p>' + FIG + "</section>");
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      url = String(url); seen.push((init && init.method || "GET") + " " + url);
      const json = (b) => new Response(JSON.stringify(b), { status: 200, headers: { "content-type": "application/json" } });
      if (/\/rpc\/team_pass_ok/.test(url)) return json(true);
      if (/\/cpl_library\?id=eq\./.test(url)) return json([row]);
      if (/\/cpl_library_drafts\?id=eq\./.test(url)) return json(draftHtml == null ? [] : [{ html: draftHtml }]);
      if (url.indexOf(N.STARTER_SLUG + "/") >= 0) return new Response(starter, { status: 200 });
      if (/api\.anthropic\.com/.test(url)) {
        systems.push(JSON.parse(init.body).system); asks.push(JSON.stringify(JSON.parse(init.body).messages));
        return json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(PLAN) }], usage: { input_tokens: 1, output_tokens: 1 } });
      }
      return json([]);
    };
    try {
      await import(pathToFileURL(file).href);
      const res = await handler(new Request("https://x.supabase.co/functions/v1/library-revise-draft", { method: "POST",
        headers: { "content-type": "application/json", "x-team-pass": "open-sesame" }, body: JSON.stringify({ id: row.id, by: "Sam", step: "plan" }) }));
      const out = await res.json().catch(() => ({}));
      check("F: ⭐ a new piece built on an earlier draft answers step plan with a plan, not an edits answer (COBIx on #4523)",
        res.status === 200 && out.step === "plan" && !!out.plan && out.plan.sections.length === 3 && !("edits" in out), res.status + " " + JSON.stringify(out).slice(0, 200));
      check("F: it asks the model for a plan from the starter, never for edits to the earlier draft",
        systems.length === 1 && /^You plan a new public page/.test(systems[0]) && !/"edits"/.test(systems[0]), seen.join(" | ").slice(0, 300));
      // S819 (the Module 3.3 finding): the draft the request builds on is the page the changes are made to.
      const a = asks[0] || "";
      check("F2: ⭐ the earlier draft is read, for this record only, and goes to the model as the draft in hand",
        seen.some((u) => u.indexOf("cpl_library_drafts?id=eq." + BASE + "&library_id=eq." + row.id) >= 0) && /<draft>/.test(a) && /Six thousand words stand in here\./.test(a) && /The draft in hand/.test(a), a.slice(0, 200));
      check("F2: the request says what to change in it, by whom", /Changes asked for by Sam, to make to the draft in hand:\\nPlace the pictures in the guide\./.test(a), a.slice(-600));
      check("F2: a placed picture goes back as its marker, and the contents list COBI builds is left out",
        /\[\[picture 3: MAP Main Menu with Settings & Users boxed in red\]\]/.test(a) && !/img\/3\.webp/.test(a) && !/cpl-contents/.test(a.slice(a.indexOf("<draft>"))));
      draftHtml = null; const before = systems.length;
      const res2 = await handler(new Request("https://x.supabase.co/functions/v1/library-revise-draft", { method: "POST",
        headers: { "content-type": "application/json", "x-team-pass": "open-sesame" }, body: JSON.stringify({ id: row.id, by: "Sam", step: "plan" }) }));
      const out2 = await res2.json().catch(() => ({}));
      check("F2: ⭐ a draft that cannot be read stops the request before any model call, and the message names Start over from the brief",
        res2.status === 409 && /could not be read/.test(out2.error || "") && /Start over from the brief/.test(out2.error || "") && systems.length === before, res2.status + " " + JSON.stringify(out2).slice(0, 200));
      row.regen = { requested_at: "2026-12-10T18:20:00Z", requested_by: "Sam", publish: "show" };
      const res3 = await handler(new Request("https://x.supabase.co/functions/v1/library-revise-draft", { method: "POST",
        headers: { "content-type": "application/json", "x-team-pass": "open-sesame" }, body: JSON.stringify({ id: row.id, by: "Sam", step: "plan" }) }));
      check("F2: a request that names no earlier draft (Start over from the brief, a first draft) carries none", res3.status === 200 && !/<draft>/.test(asks[asks.length - 1] || "x<draft>"));
      check("F: the plan step stores nothing", !seen.some((u) => /^(POST|PATCH) .*\/rest\/v1\/cpl_library/.test(u)));
    } finally {
      globalThis.fetch = realFetch; delete globalThis.Deno;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  {
    const NP = await import(require("url").pathToFileURL(path.resolve("chatbox/supabase/functions/library-revise-draft/new_page.mjs")).href);
    check("F3: a page with no <main> gives no draft in hand", NP.draftInHand("<html><body><p>x</p></body></html>") === "" && NP.draftInHand(null) === "");
    const h = NP.draftInHand('<html><body><main id="main"><p>One</p><figure class="shot"><a href="img/12.png" target="_blank" rel="noopener"><img src="img/12.png" alt="A [boxed] &lt;menu&gt;" width="10" height="10" loading="lazy"></a></figure></main><footer>f</footer></body></html>');
    check("F3: the draft in hand is the <main> alone, and its marker's words carry no bracket or angle", /^<main id="main">/.test(h) && /<\/main>$/.test(h) && !/footer/.test(h) && /<p>\[\[picture 12: A boxed menu\]\]<\/p>/.test(h), h);
  }
  {
    const NP = await import(require("url").pathToFileURL(path.resolve("chatbox/supabase/functions/library-revise-draft/new_page.mjs")).href);
    const PX = await import(require("url").pathToFileURL(path.resolve("chatbox/supabase/functions/library-revise-draft/pictures.mjs")).href);
    const fig = PX.figureHtml({ n: 4, mime: "image/webp", width: 800, height: 400 }, 'Settings & "Users" boxed in red');
    const back = PX.placePictures("<html><head><style>a{}</style></head><body>" + NP.draftInHand("<main>" + fig + "</main>") + "</body></html>", [{ n: 4, mime: "image/webp", width: 800, height: 400 }]);
    check("F3: ⭐ a picture written back as its marker is placed again as the same figure", back.placed.join() === "4" && back.html.indexOf(fig) >= 0, back.html.slice(0, 300));
  }
  let pass = 0;
  results.forEach(([n, okk, why]) => { if (okk) pass += 1; console.log((okk ? "ok   " : "FAIL ") + n + (okk || !why ? "" : "  — " + why)); });
  console.log("\n" + pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
