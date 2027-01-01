// Sierra standalone page (sierra/index.html + sierra/sierra.js) — jsdom test.
//
// Guards:
//  (a) the page loads sierra.js + has the chat-first structure (log, form, input, send);
//  (b) wiring puts a starter question in the question box's placeholder, one
//      per painting (the 2026-10-08 redesign moved them there from a row of
//      pills), and exposes the pure helpers;
//  (c) submit POSTs to the shared cpl-chat function with {query, session_id, history}
//      + the anon apikey/Authorization, shows the user turn, and streams the SSE
//      answer into a bot bubble with markdown;
//  (d) MULTI-TURN — the prior turn rides in `history` on the next request;
//  (e) XSS-safe — a crafted streamed delta injects no live <script>/<img>;
//  (f) graceful when fetch is unavailable;
//  (g) THE READER — no audience pick (Open Asks Sheet 136 card 2, "infer",
//      2026-10-27): the first Ask sends at once with no `audience`, and a pick
//      COBI stored under the shared key is neither shown nor sent;
//  (h) FEEDBACK — 👍/👎 under each answer calls the sierra_feedback_upsert RPC
//      (rating, turn_id, page, Q/A snapshot — a direct table upsert would
//      trip RLS since anon has no SELECT) and the optional note re-upserts the
//      SAME turn row;
//  (i) feedbackPayload clamps note/question/response lengths.
//
// Run from repo root: `npm test` (or `node tests/sierra_page.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

const HTML = fs.readFileSync("sierra/index.html", "utf8");
const SRC = fs.readFileSync("sierra/sierra.js", "utf8");

function streamResp(deltas) {
  const enc = new TextEncoder();
  const events = deltas.map((t) => "event: text\ndata: " + JSON.stringify({ text: t }) + "\n\n");
  events.push("event: done\ndata: {}\n\n");
  let i = 0;
  return {
    ok: true, status: 200,
    body: { getReader: () => ({
      read: () => i < events.length
        ? Promise.resolve({ value: enc.encode(events[i++]), done: false })
        : Promise.resolve({ value: undefined, done: true }),
      releaseLock: function () {},
    }) },
    text: () => Promise.resolve(deltas.join("")),
  };
}

function loadDom(opts) {
  opts = opts || {};
  const dom = new JSDOM(HTML, { runScripts: "outside-only",
    url: "https://cpl-initiative.github.io/cpl-project-tracker/sierra/" });
  const w = dom.window;
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  const requests = [];
  w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
  w.requestAnimationFrame = function (cb) { return setTimeout(cb, 0); };
  // The audience pick is required before send — pre-seed it for the legacy
  // scenarios; the dedicated audience test passes noAudience to test the gate.
  if (!opts.noAudience) {
    try { w.localStorage.setItem("cplSierraAudience.v1", "student"); } catch (e) { /* ignore */ }
  }
  // A page that frames her in the Ask Sierra side bar (the Fact Sheet, the funding page).
  if (opts.parent !== undefined) {
    Object.defineProperty(w, "parent", { configurable: true, get: function () {
      if (opts.parent === "cross-origin") throw new Error("SecurityError: a cross-origin frame");
      return opts.parent;
    } });
  }
  if (opts.noFetch) { try { delete w.fetch; } catch (e) { w.fetch = undefined; } }
  else w.fetch = function (url, init) {
    const body = init && init.body ? JSON.parse(init.body) : null;
    requests.push({ url: String(url), init: init, body: body });
    const d = typeof opts.deltas === "function" ? opts.deltas(requests.length) : (opts.deltas || ["Hello ", "**world**"]);
    return Promise.resolve(streamResp(d));
  };
  w.eval(SRC);
  // Force wiring deterministically (jsdom may defer DOMContentLoaded); wire() is idempotent.
  w.document.dispatchEvent(new w.Event("DOMContentLoaded", { bubbles: false }));
  return { dom: dom, w: w, API: w.CPL_SIERRA_PAGE, requests: requests };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function drain(n) { for (let i = 0; i < (n || 12); i++) await tick(); }
function submit(w, text) {
  w.document.getElementById("s-input").value = text;
  w.document.getElementById("s-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
}
function lastBotBubble(w) {
  const b = w.document.querySelectorAll("#s-log .s-msg.s-bot .s-bubble");
  return b[b.length - 1];
}

// ── Part A — static wiring ──
check("index.html loads sierra.js", /<script src="\.\/sierra\.js"><\/script>/.test(HTML));
check("index.html has the chat structure", /id="s-log"/.test(HTML) && /id="s-form"/.test(HTML) &&
  /id="s-input"/.test(HTML) && /id="s-send"/.test(HTML));
check("index.html has no audience selector (Sheet 136 card 2)", !/id="s-audience"/.test(HTML) && !/s-aud-line/.test(HTML));
check("favicon references the repo-root seal", /href="\.\.\/cccco_seal\.png"/.test(HTML));
check("standalone — no COBI tab nav present", !/data-tab=/.test(HTML) && !/cpl-tab/.test(HTML));
{
  const { API } = loadDom();
  check("exposes CPL_SIERRA_PAGE helpers", API && typeof API.renderMarkdown === "function" &&
    typeof API.parseSse === "function" && /\/functions\/v1\/cpl-chat$/.test(API.CHAT_URL));
}

(async function () {
  // ── (b) starter questions: one in the placeholder, a few as words ──
  // The library look (Sam, 2026-10-24: "switching the paintings out and having no
  // pics") put a few starters where the paintings were, each a word that asks
  // itself; the box's placeholder keeps the first.
  {
    const { w, API, requests: requests0 } = loadDom({ noAudience: true });
    const input = w.document.getElementById("s-input");
    check("wiring puts a starter question in the box's placeholder",
      API.SUGGESTED.length >= 3 && input.placeholder === "Try: " + API.SUGGESTED[0]);
    check("a starter references the offerings capability (NCCER/OSHA/construction)",
      API.SUGGESTED.some((q) => /NCCER|OSHA|construction|welding/i.test(q)));
    const tries = w.document.querySelectorAll("#s-try-list .s-try-q");
    check("the landing offers its starter questions as words, one button each",
      tries.length === 3 && API.TRIES.length === 3 &&
      Array.prototype.every.call(tries, (b, i) => b.tagName === "BUTTON" && b.type === "button" && b.textContent === API.TRIES[i]));
    tries[0].click();
    await drain(14);
    check("a starter asks itself at once, with no audience picked",
      requests0.length === 1 && requests0[0].body.query === API.TRIES[0] && !("audience" in requests0[0].body));
    w.close();
  }
  {
    const { w, API, requests } = loadDom();
    w.document.querySelectorAll("#s-try-list .s-try-q")[1].click();
    await drain(14);
    check("with a pick stored by COBI, a starter still sends itself to Sierra",
      requests.length === 1 && requests[0].body && requests[0].body.query === API.TRIES[1] &&
      w.document.body.getAttribute("data-view") === "asking");
    w.close();
  }

  // ── (c) submit → POST + streamed answer ──
  {
    const { w, requests } = loadDom();
    submit(w, "How many students has CPL served?");
    await drain(14);
    check("submit POSTs exactly to the shared cpl-chat function",
      requests.length === 1 && /\/functions\/v1\/cpl-chat$/.test(requests[0].url) && requests[0].init.method === "POST");
    check("request carries the public key on apikey and no Authorization",
      requests[0].init.headers.apikey === w.CPL_API.key && !("Authorization" in requests[0].init.headers));
    check("body = {query, session_id, history(array)} (opts into multi-turn)",
      requests[0].body.query === "How many students has CPL served?" &&
      typeof requests[0].body.session_id === "string" && Array.isArray(requests[0].body.history) &&
      requests[0].body.history.length === 0);
    check("the user message is shown", /How many students has CPL served\?/.test(w.document.getElementById("s-log").textContent));
    const bub = lastBotBubble(w);
    check("streamed answer renders into a bot bubble with markdown", bub && /Hello/.test(bub.textContent) && !!bub.querySelector("strong"));
    check("the landing folds away at the first question: asking view, the bar docked",
      w.document.body.getAttribute("data-view") === "asking" &&
      w.document.getElementById("s-form").parentNode.id === "s-dock");
  }

  // ── (d) multi-turn — prior turn rides in history ──
  {
    const { w, requests } = loadDom();
    submit(w, "Which colleges teach welding?");
    await drain(14);
    submit(w, "How about near Long Beach?");
    await drain(14);
    check("second request carries the prior turn in history",
      requests.length === 2 && Array.isArray(requests[1].body.history) && requests[1].body.history.length >= 2 &&
      requests[1].body.history[0].role === "user" && /welding/.test(requests[1].body.history[0].content));
  }

  // ── (e) XSS-safe — crafted delta injects nothing live ──
  {
    const { w } = loadDom({ deltas: ['<img src=x onerror="alert(1)">', "<script>alert(2)</script>"] });
    submit(w, "test");
    await drain(14);
    const bub = lastBotBubble(w);
    check("no live <img> injected", bub && !bub.querySelector("img"));
    check("no live <script> injected", bub && !bub.querySelector("script"));
    check("the crafted markup shows as escaped text", bub && /alert\(1\)|alert\(2\)/.test(bub.textContent));
  }

  // ── (f) graceful with no fetch ──
  {
    const { w } = loadDom({ noFetch: true });
    submit(w, "hi");
    await drain(14);
    const bub = lastBotBubble(w);
    check("no-fetch shows a friendly error, not a crash", bub && /couldn.t reach|something went wrong/i.test(bub.textContent));
  }

  // ── (h) the page beside her names her starters and her surface (Open Asks Sheet 126 card 1) ──
  {
    const host = { CPL_SIERRA_SUGGESTED: ["What is Credit for Prior Learning?", "How many students has CPL served statewide?",
      "Which colleges award credit for an EMT license?", "A fourth that is not shown"], CPL_SIERRA_SURFACE: "fact-sheet" };
    const { w, requests } = loadDom({ parent: host });
    const tries = Array.prototype.map.call(w.document.querySelectorAll("#s-try-list .s-try-q"), (b) => b.textContent);
    check("(h) ⭐ a host page's starter questions stand in for hers, three at most, the first in the box's placeholder",
      tries.join("|") === host.CPL_SIERRA_SUGGESTED.slice(0, 3).join("|") &&
      w.document.getElementById("s-input").placeholder === "Try: What is Credit for Prior Learning?");
    submit(w, "hello?");
    await drain(14);
    check("(h) ⭐ her questions are filed under the surface the host names", requests.length === 1 && requests[0].body.surface === "fact-sheet");
    w.close();
    const bad = loadDom({ parent: { CPL_SIERRA_SUGGESTED: [42, "", "x".repeat(400)], CPL_SIERRA_SURFACE: "memory-autogen" } });
    submit(bad.w, "hello?");
    await drain(14);
    check("(h) a surface not on her list, or starters that are not short strings, leave her own",
      bad.requests.length === 1 && bad.requests[0].body.surface === "public" &&
      bad.w.document.querySelectorAll("#s-try-list .s-try-q")[0].textContent === bad.API.SUGGESTED[1]);
    bad.w.close();
    const far = loadDom({ parent: "cross-origin" });
    submit(far.w, "hello?");
    await drain(14);
    check("(h) a cross-origin parent (the vendor frame on map.rccd.edu) throws, and she keeps her own",
      far.requests.length === 1 && far.requests[0].body.surface === "public" && far.API.TRIES[0] === far.API.SUGGESTED[1]);
    far.w.close();
    // The page beside her answers on its own view too, so it hears each question as she sends it (Sam, 2026-12-29).
    const heard = [], near = loadDom({ parent: { CPL_SIERRA_HEARD: (q) => { heard.push(q); throw new Error("the page failed"); } } });
    submit(near.w, "can i get credit for my emt?");
    await drain(14);
    submit(near.w, "at Moreno Valley?");
    await drain(14);
    check("(h) ⭐ the page beside her hears each question in the reader's words", heard.join("|") === "can i get credit for my emt?|at Moreno Valley?", heard);
    check("(h) ⭐ and a page that fails never stops her answer", near.requests.length === 2 && /Hello/.test(lastBotBubble(near.w).textContent), near.requests.length);
    near.w.close();
    check("(h) nothing reads starters or a surface from the address", !/get\(["']tries["']\)|get\(["']surface["']\)/.test(SRC));
  }

  // ── (g) the reader: no pick asked, none sent ──
  {
    const { w, requests } = loadDom({ noAudience: true });
    check("no audience row on the page", !w.document.getElementById("s-audience") && !w.document.getElementById("s-aud-line"));
    submit(w, "hello?");
    await drain(14);
    check("the first Ask sends at once, with no `audience`",
      requests.length === 1 && requests[0].body.query === "hello?" && !("audience" in requests[0].body));
    check("and asks nothing in the status line", !/who are you asking as/i.test(w.document.getElementById("s-status").textContent));
  }
  {
    const { w, requests } = loadDom();   // a pick COBI stored under the shared key
    submit(w, "hello?");
    await drain(14);
    check("a pick COBI stored is not sent", requests.length === 1 && !("audience" in requests[0].body));
  }

  // ── (h) feedback — 👍/👎 + note upsert ──
  {
    const { w, requests } = loadDom();
    submit(w, "Which colleges give credit for a real estate license?");
    await drain(14);
    const fb = w.document.querySelector("#s-log .s-fb");
    check("a feedback bar renders under the answer", !!fb);
    const btns = fb ? fb.querySelectorAll(".s-fb-btn") : [];
    check("it offers 👍 and 👎", btns.length === 2);
    btns[0].click();
    await drain(4);
    let fbReqs = requests.filter((r) => /\/rest\/v1\/rpc\/sierra_feedback_upsert$/.test(r.url));
    check("clicking 👍 calls the feedback RPC with a rating (turn_id present)",
      fbReqs.length === 1 && fbReqs[0].body.p_rating === "up" &&
      typeof fbReqs[0].body.p_turn_id === "string" && fbReqs[0].body.p_turn_id.length >= 8);
    check("the row carries page + the Q/A snapshot, and no audience",
      fbReqs[0].body.p_audience === null && fbReqs[0].body.p_page === "sierra" &&
      /real estate/.test(fbReqs[0].body.p_question) && fbReqs[0].body.p_response.length > 0);
    const noteWrap = fb.querySelector(".s-fb-note");
    check("the optional note box appears after rating", noteWrap && noteWrap.hidden === false);
    noteWrap.querySelector("input").value = "Missing my college";
    noteWrap.querySelector("button").click();
    await drain(4);
    fbReqs = requests.filter((r) => /\/rest\/v1\/rpc\/sierra_feedback_upsert$/.test(r.url));
    check("Send note re-upserts the SAME turn row with the note",
      fbReqs.length === 2 && fbReqs[1].body.p_note === "Missing my college" &&
      fbReqs[1].body.p_turn_id === fbReqs[0].body.p_turn_id);
  }

  // ── (i) feedbackPayload clamps ──
  {
    const { API } = loadDom();
    const p = API.feedbackPayload({
      turnId: "t-123456789", rating: "down",
      note: "x".repeat(3000), question: "q".repeat(5000), response: "r".repeat(20000),
    });
    check("feedbackPayload clamps note/question/response lengths",
      p.p_note.length === 2000 && p.p_question.length === 4000 && p.p_response.length === 12000);
    check("feedbackPayload nulls an absent note",
      API.feedbackPayload({ turnId: "t-123456789", rating: "up" }).p_note === null);
  }

  // ── report ──
  let pass = 0;
  for (const [name, ok] of results) { console.log((ok ? "  ok  " : "FAIL  ") + name); if (ok) pass++; }
  console.log("\nsierra_page.test.js: " + pass + "/" + results.length + " checks passed");
  if (pass !== results.length) process.exit(1);
})();
