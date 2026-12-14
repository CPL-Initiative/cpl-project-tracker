// The Library's draft writer, four changes Sam ruled on 2026-12-13 (Session 806) and a fifth he added the same day.
//
//   A. Include a quiz: a "Take a Quiz" section at the end of the page, drawn from the page, each question a fieldset
//      with its legend, radio choices inside their labels and the answer in a details; the allowlist takes exactly that
//      markup and nothing more; the plan carries the quiz as its last section.
//   B. The contents list: one plain list in the body's font. Its h3 entries carried class="sub", the starter's hero
//      subtitle class (large serif), so every other entry rendered large. In a hero page the list now opens the body.
//   C. Stray entities: "The counselor&#x27;s goal". The list read back only &nbsp; and &amp; before escaping, so every
//      other reference was escaped twice; buildNewPage's title, description and foot line had the same fault.
//   D. No Ask Sierra in a draft: COBI shows its own beside a draft, so a draft carries no chip or chip look; the
//      revise instructions no longer ask the model to keep one (scripts/library_page.py puts one back at publish;
//      tests/library_publish_test.py guards that half).
//   E. Keep the document's words as written (Sam: "sometimes we don't want to change the language of a doc, for
//      contracts, regulations, memos, etc."): a request flag, or the brief's own wording, puts the as-written rule
//      in the plan and part prompts; both flags ride on the stored regen so a redraft keeps them.
//
// Run: node tests/library_draft_quiz_and_frame.test.js
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const DIR = path.resolve("chatbox/supabase/functions/library-revise-draft");
const FN = fs.readFileSync(path.join(DIR, "index.ts"), "utf8");

const question = (n) => '<fieldset class="card"><legend>' + n + '. Who decides whether a course earns CPL?</legend>' +
  '<label><input type="radio" name="q' + n + '" value="a"> Faculty in the discipline</label>' +
  '<label><input type="radio" name="q' + n + '" value="b"> The student</label>' +
  '<label><input type="radio" name="q' + n + '" value="c"> A vendor</label>' +
  '<details><summary>Show the answer</summary><p>Faculty in the discipline: the page says they review each request.</p></details></fieldset>';
const QUIZ = '<section aria-labelledby="h-take-a-quiz"><h2 id="h-take-a-quiz">Take a Quiz</h2><p>Check what you learned.</p>' +
  [1, 2, 3, 4, 5].map(question).join("") + "</section>";
const HERO = '<div class="hero"><div class="hero-in"><div class="eyebrow">Guide</div><h1>Counseling and CPL</h1><p class="sub">For counselors</p></div></div>';

(async () => {
  const N = await import(path.join(DIR, "new_page.mjs"));
  const C = await import(path.join(DIR, "contents.mjs"));
  const T = await import(path.join(DIR, "sierra_text.mjs"));
  const starter = fs.readFileSync("library/" + N.STARTER_SLUG + "/index.html", "utf8");

  // ── Z. a reference past U+10FFFF (COBIx on #4747) ───────────────────────
  let zN, zT;
  try { zN = N.decodeEntities("a&#99999999;b&#x110000;c&#x1F600;"); } catch (e) { zN = e; }
  try { zT = T.decodeText("a&#99999999;b&#x110000;c&#x1F600;"); } catch (e) { zT = e; }
  check("Z: ⭐ decodeEntities reads a reference past U+10FFFF as nothing, never throws", zN === "abc\u{1F600}", String(zN));
  check("Z: ⭐ decodeText reads a reference past U+10FFFF as nothing, never throws", zT === "abc\u{1F600}", String(zT));

  // ── A. the quiz ─────────────────────────────────────────────────────────
  const main = '<main id="main">' + HERO + '<div class="body"><section aria-labelledby="h-a"><h2 id="h-a">Steps</h2><p>Faculty review each request.</p></section>' + QUIZ + "</div></main>";
  check("A: ⭐ the quiz's markup passes the allowlist", N.mainProblems(main).length === 0, N.mainProblems(main).join("; "));
  check("A: ⭐ a quiz that needs no outside script: radio inputs in labels, answers in details, no form or script",
    !/<script|<form|onclick/i.test(QUIZ) && N.quizProblems(QUIZ).length === 0, N.quizProblems(QUIZ).join("; "));
  for (const [what, bad] of [["a text input", main.replace('type="radio" name="q1" value="a"', 'type="text" name="q1" value="a"')],
    ["an input with no type", main.replace('<input type="radio" name="q1" value="a">', '<input name="q1" value="a">')],
    ["a handler on an input", main.replace('value="a">', 'value="a" onchange="x()">')],
    ["a form", main.replace("<fieldset", "<form><fieldset").replace("</fieldset></section>", "</fieldset></form></section>")],
    ["a checked attribute", main.replace('value="a">', 'value="a" checked>')]]) {
    check("A: the allowlist still refuses " + what, N.mainProblems(bad).length > 0);
  }
  check("A: a quiz with no answers to open, too few questions or another heading is named",
    N.quizProblems(QUIZ.replace(/<details>[\s\S]*?<\/details>/g, "")).length > 0 &&
    N.quizProblems('<section aria-labelledby="h-take-a-quiz"><h2 id="h-take-a-quiz">Take a Quiz</h2>' + question(1) + "</section>").length > 0 &&
    N.quizProblems(QUIZ.replace(">Take a Quiz<", ">Quiz<")).length > 0);
  const plan = N.checkPlan({ title: "T", hero: HERO, sections: [{ id: "h-a", heading: "Steps" }, { id: "h-quiz", heading: "Take a Quiz" }] }).plan;
  const withQuiz = N.withQuizSection(plan);
  check("A: ⭐ the plan carries one quiz, its last section, whatever quiz the model planned",
    withQuiz.sections.length === 2 && withQuiz.sections[1].id === N.QUIZ_ID && withQuiz.sections[1].heading === "Take a Quiz" &&
    N.withQuizSection(withQuiz).sections.length === 2);
  const full = { title: "T", hero: HERO, sections: Array.from({ length: N.MAX_SECTIONS }, (_, i) => ({ id: "h-s" + i, heading: "S" + i })) };
  check("A: a full plan still takes the quiz on its way back from the card",
    !N.checkPlan(N.withQuizSection(N.checkPlan(full).plan)).error && !!N.checkPlan({ ...full, sections: full.sections.concat([{ id: "h-more", heading: "M" }]) }).error);
  check("A: the quiz counts against Sierra's reading budget like any section", /Faculty in the discipline: the page says/.test(T.readingText(main)));
  const page = N.buildNewPage(starter, "counseling-and-cpl-x1", { title: "Counseling and CPL", main });
  const qd = new JSDOM(page.html).window.document;
  check("A: in the starter's frame each question is a fieldset with a legend and labeled radio choices",
    qd.querySelectorAll("#main fieldset.card").length === 5 && Array.from(qd.querySelectorAll("#main fieldset")).every((f) =>
      f.querySelector("legend") && f.querySelectorAll("label > input[type=radio]").length === 3 && f.querySelector("details > summary")));

  // ── B and C. the contents list and its words ────────────────────────────
  const body = ["The counselor&#x27;s goal", "Steps &amp; forms", "What &ldquo;CPL&rdquo; means"].map((h, i) =>
    '<section aria-labelledby="s' + i + '"><h2>' + h + "</h2><h3>Part " + i + "</h3><p>" + "Words a reader reads. ".repeat(700) + "</p></section>").join("");
  const long = '<!doctype html><html><head><title>T</title></head><body><main id="main">' + HERO + '<div class="body">' + body + "</div></main></body></html>";
  const listed = C.withContents(long);
  const ld = new JSDOM(listed).window.document;
  const entries = Array.from(ld.querySelectorAll("nav.cpl-contents li"));
  check("B: ⭐ no entry carries the starter's .sub (hero subtitle) class, so the entries share one size",
    entries.length === 6 && !ld.querySelector("nav.cpl-contents .sub") && ld.querySelectorAll("nav.cpl-contents li.cpl-contents-sub").length === 3);
  check("B: in a hero page the list opens the body, outside the hero",
    !ld.querySelector(".hero nav.cpl-contents") && ld.querySelector(".body > nav.cpl-contents:first-child") !== null);
  check("B: the links are plain #id links to the headings (they work on the published page)",
    entries.every((li) => { const a = li.querySelector("a"); return /^#/.test(a.getAttribute("href")) && ld.getElementById(a.getAttribute("href").slice(1)); }));
  const texts = entries.map((li) => li.textContent);
  check("C: ⭐ a heading's references are read once: the list says counselor's, never &#x27;",
    texts[0] === "The counselor's goal" && texts[2] === "Steps & forms" && texts[4] === "What “CPL” means" && !/&#x27;|&amp;|&ldquo;/.test(texts.join("|")),
    JSON.stringify(texts));
  check("C: the heading's own markup is left as written", listed.includes("<h2 id=\"the-counselor-s-goal\">The counselor&#x27;s goal</h2>"));
  const built = N.buildNewPage(starter, "x-y", { title: "The counselor&#x27;s goal", description: "Steps &amp; forms", main,
    published: "Published by the California Community Colleges Chancellor&#x27;s Office. Draft 1, December 13, 2026." });
  const bd = new JSDOM(built.html).window.document;
  check("C: ⭐ the title, description and foot line are escaped once, so an entity the model copied reads as its character",
    bd.title === "The counselor's goal" && bd.querySelector('meta[name="description"]').getAttribute("content") === "Steps & forms" &&
    /Chancellor's Office\. Draft 1/.test(bd.querySelector("footer.foot p").textContent), bd.title);

  // ── D. no Ask Sierra in a draft ─────────────────────────────────────────
  const bare = N.withoutSierra(built.html);
  check("D: ⭐ a draft built from the starter carries no Ask Sierra chip, note or look",
    /sierra\/sidebar\.js/.test(built.html) && !/sierra\/sidebar\.js|Ask Sierra:|--sierra-bar-/.test(bare));
  check("D: it keeps the rest of the frame: header, theme line, foot", /<header class="cplh"/.test(bare) && bare.includes('localStorage.getItem("cpl_theme")') && /<footer class="foot">/.test(bare));
  check("D: a stamped copy (?v=) goes too", !/sidebar/.test(N.withoutSierra('<script src="../../sierra/sidebar.js?v=ec58e874" defer></script>')));
  check("D: ⭐ the function takes the chip out on both paths, after the contents list",
    (FN.match(/done\.html = withContents\(done\.html\);\s*\/\/[^\n]*\n\s*done\.html = withoutSierra\(done\.html\);/g) || []).length === 1 &&
    (FN.match(/built\.html = withContents\(built\.html as string\);\s*\/\/[^\n]*\n\s*built\.html = withoutSierra\(built\.html as string\);/g) || []).length === 1);
  check("D: the revise rules no longer ask the model to keep the chip", !/Keep the page's structure:[^\n]*the Ask Sierra chip/.test(FN) && /carries no Ask Sierra chip/.test(FN));

  // ── E. the request's flags ──────────────────────────────────────────────
  check("E: the card's flag wins; else the stored regen's; else off",
    JSON.stringify(N.requestFlags({ quiz: true }, {})) === '{"quiz":true,"as_written":false}' &&
    JSON.stringify(N.requestFlags({}, { quiz: true, as_written: true })) === '{"quiz":true,"as_written":true}' &&
    JSON.stringify(N.requestFlags({ quiz: false }, { quiz: true })) === '{"quiz":false,"as_written":false}');
  check("E: ⭐ the brief's own 'stays as written' wording turns as_written on",
    N.requestFlags({}, {}, "The memo's words stay as written.").as_written && N.requestFlags({}, null, "", "Keep the regulation verbatim").as_written &&
    !N.requestFlags({}, {}, "Write a short guide.").as_written);
  check("E: the plan and part rules carry as_written; only the quiz part carries the quiz's pattern",
    N.planRules({ as_written: true }).includes(N.AS_WRITTEN_RULE) && N.partRules({ as_written: true }, false).includes(N.AS_WRITTEN_RULE) &&
    !N.partRules({ as_written: true, quiz: true }, false).includes("Take a Quiz") && N.partRules({ quiz: true }, true).includes(N.QUIZ_MARKUP) &&
    N.planRules({ quiz: true }).includes("plan none yourself") && N.planRules({}) === "" && N.partRules({}, false) === "");
  check("E: ⭐ both flags are stored on the draft's request and the record's regen, on both paths",
    (FN.match(/quiz: flags\.quiz, as_written: flags\.as_written/g) || []).length === 2 &&
    (FN.match(/quiz: ctx\.flags\.quiz, as_written: ctx\.flags\.as_written/g) || []).length === 2);

  // The handler itself, under Node 22+ (TypeScript stripped; Deno, the database, Pages and the model stubbed): with
  // as_written and quiz on, the plan prompt and every part prompt carry the as-written rule, the plan comes back with
  // the quiz last, and only the quiz part gets the quiz's pattern. Node 20 reads the source instead.
  const strip = require("module").stripTypeScriptTypes;
  if (typeof strip !== "function") {
    console.log("note E: Node " + process.version + " cannot strip TypeScript; E reads the handler's source");
    check("E: ⭐ the plan and part prompts carry the request's flag rules",
      /PLAN_INSTRUCTIONS \+ SHARED_RULES \+ planRules\(ctx\.flags\)/.test(FN) && /PART_INSTRUCTIONS \+ SHARED_RULES \+ partRules\(ctx\.flags, isQuiz\)/.test(FN) &&
      /if \(ctx\.flags\.quiz\) p\.plan = withQuizSection\(p\.plan\)/.test(FN));
  } else {
    const os = require("os");
    const { pathToFileURL } = require("url");
    const js = strip(FN).replace(/from "\.\/([a-z_]+\.mjs)"/g, (_, f) => 'from "' + pathToFileURL(path.join(DIR, f)).href + '"');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "library-quiz-"));
    const file = path.join(tmp, "index.mjs");
    fs.writeFileSync(file, js);
    let handler = null;
    const env = { SUPABASE_ANON_KEY: "anon-key", ANTHROPIC_API_KEY: "test" };
    globalThis.Deno = { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } };
    const row = { id: "11111111-1111-1111-1111-111111111111", slug: "a-memo-x1", title: "A memo", kind: "guide", status: "requested", url: null,
      refresh_note: null, sources: [{ title: "Memo", text: "The memo's words." }], regen: null, brief: { say: "Post the memo." } };
    const PLAN = { title: "A memo", description: "d", published: "p", summary: "s", hero: HERO, sections: [{ id: "h-a", heading: "Section A" }] };
    const systems = [], asks = [];
    let answer = PLAN;
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      url = String(url);
      const json = (b) => new Response(JSON.stringify(b), { status: 200, headers: { "content-type": "application/json" } });
      if (/\/rpc\/team_pass_ok/.test(url)) return json(true);
      if (/\/cpl_library\?id=eq\./.test(url)) return json([row]);
      if (url.indexOf(N.STARTER_SLUG + "/") >= 0) return new Response(starter, { status: 200 });
      if (/api\.anthropic\.com/.test(url)) {
        systems.push(JSON.parse(init.body).system); asks.push(JSON.stringify(JSON.parse(init.body).messages));
        return json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(answer) }], usage: { input_tokens: 1, output_tokens: 1 } });
      }
      return json([]);
    };
    const call = async (b) => {
      const res = await handler(new Request("https://x.supabase.co/functions/v1/library-revise-draft", { method: "POST",
        headers: { "content-type": "application/json", "x-team-pass": "open-sesame" }, body: JSON.stringify({ id: row.id, by: "Sam", ...b }) }));
      return { status: res.status, out: await res.json().catch(() => ({})) };
    };
    try {
      await import(pathToFileURL(file).href);
      const p = await call({ step: "plan", quiz: true, as_written: true });
      const got = p.out.plan || { sections: [] };
      check("E: ⭐ with as_written, the plan prompt carries the as-written rule", systems.length === 1 && systems[0].includes(N.AS_WRITTEN_RULE));
      check("E: with quiz, the plan comes back with Take a Quiz last", p.status === 200 && got.sections.length === 2 && got.sections[1].id === N.QUIZ_ID, JSON.stringify(p.out).slice(0, 200));
      answer = { html: '<section aria-labelledby="h-a"><h2 id="h-a">Section A</h2><p>The memo\'s words.</p></section>' };
      const a = await call({ step: "part", plan: got, index: 0, quiz: true, as_written: true });
      check("E: ⭐ with as_written, a part prompt carries the as-written rule, and no quiz pattern", a.status === 200 && systems[1].includes(N.AS_WRITTEN_RULE) && !systems[1].includes(N.QUIZ_MARKUP));
      answer = { html: QUIZ };
      const q = await call({ step: "part", plan: got, index: 1, quiz: true, as_written: true, parts: [a.out.html] });
      check("E: ⭐ the quiz part gets the quiz's pattern and the page's written text to draw from",
        q.status === 200 && systems[2].includes(N.QUIZ_MARKUP) && /<page-text>[^<]*The memo's words\./.test(asks[2]), q.status + " " + JSON.stringify(q.out).slice(0, 200));
      answer = { html: '<section aria-labelledby="h-take-a-quiz"><h2 id="h-take-a-quiz">Take a Quiz</h2></section>' };
      const bad = await call({ step: "part", plan: got, index: 1 });
      check("E: a quiz part with no questions is refused with Try again, even with no flag sent", bad.status === 502 && /Try again/.test(bad.out.error || ""));
    } finally {
      globalThis.fetch = realFetch; delete globalThis.Deno;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  let pass = 0;
  results.forEach(([n, okk, why]) => { if (okk) pass += 1; console.log((okk ? "ok   " : "FAIL ") + n + (okk || !why ? "" : "  — " + why)); });
  console.log("\nlibrary_draft_quiz_and_frame.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
