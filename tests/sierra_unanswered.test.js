// A question to Sierra that gets no whole answer ends in plain words and a way back, never in an endless wait.
//
// Sam, 2026-12-29: "sierra seems to be stuck processing." COBI's database had stopped answering, so her service said nothing
// for a minute and a half, and the page kept "Sierra is thinking…" on screen after the answer could no longer come.
//
// Both places a question is asked are held to the same cases: her own page, which is also COBI's panel (sierra/sierra.js), and
// the older box (cpl_chat.js).
// Run from repo root: `npm test` (or `node tests/sierra_unanswered.test.js`).
const fs = require("fs"), { JSDOM } = require("jsdom");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");
const SAY = (t) => "event: text\ndata: " + JSON.stringify({ text: t }) + "\n\n", DONE = "event: done\ndata: {}\n\n";
const FAST = 100;   // a second of the page's clock lasts a hundredth of ours

const PLACES = {
  page: { html: "sierra/index.html", src: "sierra/sierra.js", at: "sierra/", box: "#s-input", go: "#s-form", bot: ".s-bot .s-bubble", me: ".s-msg.s-user", wait: "#s-status", again: ".s-again", rated: ".s-fb" },
  box: { html: null, src: "cpl_chat.js", at: "", box: "#cplchat-input", go: ".cplchat-send", bot: null, me: null, wait: null, again: ".cplchat-again", rated: ".cplchat-fb" }
};
// `turns`: one entry a request. {hang:true} never answers; {status}; {down:true} no connection; {say:[[after seconds, words]…], end:false} speaks.
function open(place, turns) {
  const P = PLACES[place], dom = new JSDOM(P.html ? fs.readFileSync(P.html, "utf8") : "<!doctype html><body></body>", { runScripts: "outside-only", url: "https://cpl-initiative.github.io/cpl-project-tracker/" + P.at });
  const w = dom.window, sent = [], real = setTimeout, born = Date.now();
  w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder;
  w.requestAnimationFrame = (cb) => real(cb, 0);
  w.setTimeout = (f, ms, ...a) => real(f, (ms || 0) / FAST, ...a); w.clearTimeout = clearTimeout;
  w.Date.now = () => born + (Date.now() - born) * FAST;
  w.localStorage.setItem("cplSierraAudience.v1", "student"); w.sessionStorage.setItem("cplSierraAudienceOk.v1", "student");
  w.fetch = (url, init) => {
    const t = turns[Math.min(sent.length, turns.length - 1)]; let i = 0;
    sent.push({ body: JSON.parse(init.body), cut: () => !!(init.signal && init.signal.aborted) });
    if (t.hang) return new Promise(() => {});
    if (t.down) return Promise.reject(new TypeError("Failed to fetch"));
    if (t.status) return Promise.resolve({ ok: false, status: t.status, json: () => Promise.resolve({ error: t.error || "Her daily limit is reached.", code: t.code }), text: () => Promise.resolve("") });
    return Promise.resolve({ ok: true, status: 200, body: { getReader: () => ({ releaseLock() {}, read: () => {
      if (i < t.say.length) { const s = t.say[i++]; return new Promise((r) => real(() => r({ value: new TextEncoder().encode(s[1]), done: false }), s[0] * 1000 / FAST)); }
      return t.end === false ? new Promise(() => {}) : Promise.resolve({ value: undefined, done: true });
    } }) } });
  };
  w.eval(fs.readFileSync(P.src, "utf8"));
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  if (place === "box") w.CPL_CHAT.open();
  const $ = (s) => w.document.querySelector(s), log = () => $("#s-log") || $(".cplchat-log") || w.document.body;
  const seconds = (n) => new Promise((r) => real(r, n * 1000 / FAST + 25));
  const ask = async (q) => { $(P.box).value = q; if (place === "page") $(P.go).dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); else $(P.go).click(); await seconds(1); };
  return { w, sent, seconds, ask, says: () => txt(log()), again: () => [...w.document.querySelectorAll(P.again)], free: () => !$(P.box).disabled, asked: (q) => txt(log()).split(q).length - 1, rated: () => w.document.querySelectorAll(P.rated).length };
}
const WHOLE = { say: [[1, SAY("Yes, it counts.")], [1, DONE]] };

(async () => {
  for (const place of Object.keys(PLACES)) {
    const is = (n) => (place === "page" ? "her page: " : "the box: ") + n;
    let p = open(place, [{ hang: true }, WHOLE]);
    await p.ask("Does my EMT count?");
    await p.seconds(34);
    check(is("a slow answer is still waited for well past half a minute"), !p.again().length && !p.free(), p.says());
    await p.seconds(8);
    check("⭐ " + is("past 45 seconds with no word she says so, with a way back"), /I couldn.t answer in time\./.test(p.says()) && p.again().map(txt).join() === "Try again" && p.free(), p.says());
    check(is("the line to her service is closed"), p.sent[0].cut());
    check(is("nothing says she is still thinking"), !/thinking/i.test(txt(p.w.document.body).replace(/.*Try again/, "")), txt(p.w.document.body).slice(-200));
    check(is("an unanswered question is not offered for rating"), p.rated() === 0);
    p.again()[0].click(); await p.seconds(5);
    check("⭐ " + is("Try again asks the same words once"), p.sent.length === 2 && p.sent[1].body.query === "Does my EMT count?" && p.asked("Does my EMT count?") === 1, [p.sent.length, p.says()]);
    check("⭐ " + is("and the answer takes the failed one's place"), /Yes, it counts\./.test(p.says()) && !/in time/.test(p.says()) && !p.again().length && p.rated() === 1, p.says());

    p = open(place, [{ say: [], end: false }]);
    await p.ask("Does my EMT count?"); await p.seconds(50);
    check(is("a line that opens and says nothing ends the same way"), /I couldn.t answer in time\./.test(p.says()) && p.again().length === 1, p.says());

    p = open(place, [{ say: [[1, SAY("It counts in Fire Technology")]], end: false }, WHOLE]);
    await p.ask("Does my EMT count?"); await p.seconds(36);
    check("⭐ " + is("words that stop keep what came, and say the answer stopped"), /It counts in Fire Technology.*The answer stopped here\./.test(p.says()) && p.again().length === 1 && p.rated() === 0, p.says());
    await p.ask("And CNA?"); await p.seconds(5);
    check(is("half an answer is not sent back as if she had said it"), p.sent.length === 2 && JSON.stringify(p.sent[1].body.history) === "[]", JSON.stringify(p.sent[1] && p.sent[1].body.history));

    p = open(place, [{ say: [[20, SAY("One ")], [20, SAY("two ")], [20, SAY("three.")], [20, DONE]] }]);
    await p.ask("List three."); await p.seconds(90);
    check("⭐ " + is("a long answer that keeps coming is never cut"), /One two three\./.test(p.says()) && !p.again().length && p.rated() === 1, p.says());

    p = open(place, [{ status: 504 }]);
    await p.ask("Does my EMT count?"); await p.seconds(2);
    check("⭐ " + is("a failed service reads as plain words, with no code"), /I couldn.t answer just now\./.test(p.says()) && !/504|error/i.test(p.says()) && p.again().length === 1, p.says());
    p = open(place, [{ down: true }]);
    await p.ask("Does my EMT count?"); await p.seconds(2);
    check(is("no connection says what to check"), /I couldn.t reach COBI\. Check your connection\./.test(p.says()) && p.again().length === 1, p.says());
    p = open(place, [{ say: [[1, 'event: error\ndata: {"error":"overloaded_error"}\n\n'], [1, DONE]] }]);
    await p.ask("Does my EMT count?"); await p.seconds(4);
    check(is("an error her service reports is not read as having no answer"), /I couldn.t answer just now\./.test(p.says()) && !/Try rephrasing/.test(p.says()) && p.again().length === 1, p.says());
    p = open(place, [{ say: [[1, 'event: error\ndata: {"error":"empty_answer"}\n\n'], [1, DONE]] }]);
    await p.ask("Zebra?"); await p.seconds(4);
    check(is("an empty answer keeps its own words"), /Try rephrasing/.test(p.says()) && !p.again().length, p.says());
    p = open(place, [{ status: 503, error: "database_unavailable" }]);
    await p.ask("Does Norco give credit for EMT?"); await p.seconds(2);
    check("⭐ " + is("a database that does not answer is named, with a time to wait and Try again"), /I can.t reach COBI.s records right now\. Give it a few minutes\./.test(p.says()) && !/database|503/i.test(p.says()) && p.again().length === 1, p.says());
    p = open(place, [{ status: 503, error: "something else" }]);
    await p.ask("Does Norco give credit for EMT?"); await p.seconds(2);
    check(is("any other 503 keeps the plain words"), /I couldn.t answer just now\./.test(p.says()) && !/records/.test(p.says()) && p.again().length === 1, p.says());
    p = open(place, [{ status: 429, code: "daily_ip" }]);
    await p.ask("Does my EMT count?"); await p.seconds(2);
    check(is("a daily limit keeps its own words, and offers no second try"), /Her daily limit is reached\./.test(p.says()) && !p.again().length, p.says());
  }
  const bad = results.filter((r) => !r[1]);
  bad.forEach((r) => console.log("FAIL  " + r[0] + "  — " + JSON.stringify(r[2] === undefined ? "" : r[2]).slice(0, 300)));
  console.log((results.length - bad.length) + "/" + results.length + " checks passed: Sierra's unanswered questions");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
