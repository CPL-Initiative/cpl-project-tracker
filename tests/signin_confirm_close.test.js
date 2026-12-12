// The #signin-confirm page never traps the person, and its fallback shows what it says (S795, 2026-12-11).
//
// Guards:
//  (a) a Close control sits in the card; clicking it removes the page, clears the hash and makes no auth call;
//  (b) Escape closes the page; a click on the scrim closes it; a click inside the card does not;
//  (c) after closing, Escape does nothing more (the key listener is removed);
//  (d) the CSS hides `.cobi-rsi-confirm-go[hidden]`, so the dead Sign in leaves when the code fallback opens, and the
//      fallback sets `hidden` on it;
//  (e) the code box is at least 13ch wide, so all eight digits show.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const SIGNIN = fs.readFileSync(path.join(ROOT, "reviewer_signin.js"), "utf8");
const SESSION = fs.readFileSync(path.join(ROOT, "cpl_session.js"), "utf8");

const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }
const tick = () => new Promise((r) => setTimeout(r, 0));
async function ticks(n) { for (let i = 0; i < (n || 4); i++) await tick(); }

function win(hash) {
  const dom = new JSDOM('<!doctype html><body><div id="m"></div></body>', {
    url: "https://example.org/cobi/index.html" + (hash != null ? hash
      : "#signin-confirm?token_hash=pkce_abc&type=email&email=" + encodeURIComponent("t@rccd.edu")),
    runScripts: "dangerously",
  });
  const w = dom.window;
  w.__calls = [];
  w.fetch = (url, init) => { w.__calls.push(String(url)); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) }); };
  w.eval(SESSION);
  w.eval(SIGNIN);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const page = (w) => w.document.querySelector("[data-rsi-confirm]");
const auth = (w) => w.__calls.filter((u) => /\/auth\/v1\//.test(u));
const esc = (w) => w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

(async function () {
  {
    const w = win();
    await ticks(2);
    const close = page(w) && page(w).querySelector(".cobi-rsi-confirm-box [data-rsi-confirm-close]");
    check("(a) the card holds a Close button", !!close && close.tagName === "BUTTON" && close.textContent.trim() === "Close");
    close.click();
    await ticks(2);
    check("(a) Close removes the page", !page(w));
    check("(a) Close clears the confirm address from the hash", !/signin-confirm/.test(w.location.hash), w.location.hash);
    check("(a) Close makes no auth call", auth(w).length === 0, auth(w).join(" "));
  }
  {
    const w = win();
    await ticks(2);
    esc(w);
    await ticks(2);
    check("(b) Escape closes the page", !page(w));
  }
  {
    const w = win();
    await ticks(2);
    page(w).querySelector(".cobi-rsi-confirm-box").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await ticks(2);
    check("(b) a click inside the card leaves the page open", !!page(w));
    page(w).dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await ticks(2);
    check("(b) a click on the scrim closes the page", !page(w));
    w.location.hash = "#exhibits";
    await ticks(2);
    const before = w.location.hash;
    esc(w);
    await ticks(2);
    check("(c) after closing, Escape changes nothing", w.location.hash === before, w.location.hash);
  }
  {
    const w = win("#signin-confirm?type=email&email=" + encodeURIComponent("t@rccd.edu"));   // no token: the fallback
    await ticks(2);
    const css = Array.from(w.document.querySelectorAll("style")).map((s) => s.textContent).join("\n");
    check("(d) the CSS hides a hidden Sign in", /\.cobi-rsi-confirm-go\[hidden\]\{display:none;?\}/.test(css));
    const go = page(w) && page(w).querySelector("[data-rsi-confirm-go]");
    check("(d) the fallback sets hidden on the dead Sign in", !!go && go.hidden === true);
    check("(d) the fallback keeps Close", !!page(w).querySelector("[data-rsi-confirm-close]"));
    const m = css.match(/\.cobi-rsi-code\{width:(\d+(?:\.\d+)?)ch/);
    check("(e) the code box is at least 13ch wide", !!m && parseFloat(m[1]) >= 13, m && m[0]);
  }

  let pass = 0;
  for (const [n, ok, d] of results) { if (ok) pass++; else console.log("FAIL " + n + (d ? " :: " + d : "")); }
  console.log(pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})();
