// The sign-in confirm page, #signin-confirm — jsdom test.
//
// Sam, 2026-12-04, 11:53 AM PT, picked "code plus a safer link": the Magic Link email carries the 6-digit code and a
// link to #signin-confirm?token_hash=…&type=email. Microsoft 365 Safe Links opens every link before the person does
// (both of Terence's links that morning were spent that way), so opening the page must spend nothing.
//
// Guards:
//  (a) loading the confirm page makes ZERO token or verify requests, and shows the email and one Sign in control;
//  (b) clicking Sign in makes exactly one verify call, with the token hash and type email, through CPL_SESSION;
//  (c) success stores the session and returns the person to the view they asked from, with the page gone;
//  (d) a spent or expired token says so and offers the code box for the address and Send a new code;
//  (e) the code box on that fallback signs in and closes the page;
//  (f) a page with no confirm address renders nothing.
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

function b64url(o) { return Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }
const EMAIL = "terence@rccd.edu";
const HASH = "pkce_0123abcdef";
const TOKEN = b64url({ alg: "HS256", typ: "JWT" }) + "." + b64url({ email: EMAIL, role: "authenticated" }) + ".c2ln";
const AUTH = /\/auth\/v1\/(verify|token|otp|magiclink)/;

function win(opts) {
  opts = opts || {};
  const hash = opts.hash != null ? opts.hash
    : "#signin-confirm?token_hash=" + HASH + "&type=email&email=" + encodeURIComponent(EMAIL);
  const dom = new JSDOM('<!doctype html><body><div id="m"></div></body>', { url: "https://example.org/cobi/index.html" + hash, runScripts: "dangerously" });
  const w = dom.window;
  w.__calls = [];
  if (opts.stash) w.localStorage.setItem("cpl_sb_return_tab", JSON.stringify({ tab: opts.stash, at: Date.now() }));
  w.fetch = function (url, init) {
    w.__calls.push({ url: String(url), method: init && init.method, body: init && init.body ? JSON.parse(init.body) : null });
    if (/auth\/v1\/verify/.test(url)) {
      const body = init && init.body ? JSON.parse(init.body) : {};
      if (opts.spent && body.token_hash) return Promise.resolve({ ok: false, status: 403, json: () => Promise.resolve({ code: 403, error_code: "otp_expired", msg: "Email link is invalid or has expired" }) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ access_token: TOKEN, token_type: "bearer", expires_in: 3600, refresh_token: "rt1", user: { email: EMAIL } }) });
    }
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
  };
  w.eval(SESSION);
  w.eval(SIGNIN);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const authCalls = (w) => w.__calls.filter((c) => AUTH.test(c.url));
const verifyCalls = (w) => w.__calls.filter((c) => /\/auth\/v1\/verify$/.test(c.url));

(async function () {
  // ── (a) loading spends nothing ──
  {
    const w = win();
    await ticks(6);
    const page = w.document.querySelector("[data-rsi-confirm]");
    check("(a) the confirm page renders on #signin-confirm", !!page);
    check("(a) loading it makes zero token or verify requests", authCalls(w).length === 0, JSON.stringify(w.__calls));
    check("(a) loading it makes no request at all", w.__calls.length === 0, w.__calls.map((c) => c.url).join(" "));
    const who = page && page.querySelector("[data-rsi-confirm-email]");
    check("(a) it shows the reviewer's email", !!who && who.textContent === EMAIL, who && who.textContent);
    const go = page && page.querySelector("[data-rsi-confirm-go]");
    check("(a) …and one Sign in button", !!go && go.tagName === "BUTTON" && go.textContent.trim() === "Sign in");
    check("(a) …and no input, code box or send control before the click",
      !!page && !page.querySelector("input") && !page.querySelector("[data-rsi-send]"));
    check("(a) the page is a labelled dialog", !!page && page.getAttribute("role") === "dialog" && !!w.document.getElementById(page.getAttribute("aria-labelledby")));
    check("(a) nothing is stored on load", !w.sessionStorage.getItem("cpl_sb") && !w.localStorage.getItem("cpl_sb"));
    // A scanner that opens the link again, or a hashchange, still spends nothing.
    w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    await ticks(2);
    check("(a) a hashchange on the page spends nothing either", authCalls(w).length === 0);
  }

  // ── (b) + (c) the click makes exactly one verify call and returns the person ──
  {
    const w = win({ stash: "exhibits/list/left" });
    await ticks(2);
    const go = w.document.querySelector("[data-rsi-confirm-go]");
    go.click();
    go.click();   // a double click must not spend a second call
    await ticks(6);
    const v = verifyCalls(w);
    check("(b) clicking Sign in makes exactly one verify call", v.length === 1, v.length);
    check("(b) …a POST with the token hash and type email", v.length === 1 && v[0].method === "POST" && v[0].body.token_hash === HASH && v[0].body.type === "email", v[0] && JSON.stringify(v[0].body));
    check("(b) …and no other auth request", authCalls(w).length === 1, authCalls(w).map((c) => c.url).join(" "));
    const stored = JSON.parse(w.sessionStorage.getItem("cpl_sb") || "null");
    check("(c) success stores the session through the keeper", !!stored && stored.access_token === TOKEN && stored.email === EMAIL && !!w.localStorage.getItem("cpl_sb"));
    check("(c) the confirm page is gone", !w.document.querySelector("[data-rsi-confirm]"));
    check("(c) the person returns to the view they asked from", w.location.hash === "#exhibits/list/left", w.location.hash);
    check("(c) the return stash is spent", !w.localStorage.getItem("cpl_sb_return_tab"));
  }
  {
    const w = win();
    await ticks(2);
    w.document.querySelector("[data-rsi-confirm-go]").click();
    await ticks(6);
    check("(c) with nothing stashed, the token leaves the address bar", w.location.hash === "" && w.location.href.indexOf(HASH) < 0, w.location.href);
  }

  // ── (d) a spent token offers the code box and Send a new code ──
  {
    const w = win({ spent: true });
    await ticks(2);
    w.document.querySelector("[data-rsi-confirm-go]").click();
    await ticks(6);
    const page = w.document.querySelector("[data-rsi-confirm]");
    const msg = page && page.querySelector("[data-rsi-confirm-msg]");
    check("(d) a spent token stores nothing", !w.sessionStorage.getItem("cpl_sb") && !w.localStorage.getItem("cpl_sb"));
    check("(d) …the page stays", !!page);
    check("(d) …and says the link expired or was already used, in plain words",
      !!msg && /expired or was already used/i.test(msg.textContent) && !/otp_expired|403/.test(msg.textContent), msg && msg.textContent);
    const code = page && page.querySelector("[data-rsi-code]");
    check("(d) the 6-digit code box opens for the address", !!code && !!page.querySelector("[data-rsi-verify]") && page.textContent.indexOf(EMAIL) >= 0);
    const send = page && page.querySelector("[data-rsi-send]");
    check("(d) Send a new code is offered", !!send && send.textContent.trim() === "Send a new code", send && send.textContent);
    const em = page && page.querySelector("[data-rsi-email]");
    check("(d) …with the address already filled in", !!em && em.value === EMAIL);
    check("(d) the spent link's Sign in is withdrawn", !!page && page.querySelector("[data-rsi-confirm-go]").hidden === true);
    check("(d) still exactly one verify call", verifyCalls(w).length === 1);

    // ── (e) the code on the fallback signs in and closes the page ──
    code.value = "123456";
    code.dispatchEvent(new w.Event("input"));
    page.querySelector("[data-rsi-verify]").click();
    await ticks(6);
    const v = verifyCalls(w);
    check("(e) the code POSTs verify with type email, the address and the code",
      v.length === 2 && v[1].body.type === "email" && v[1].body.email === EMAIL && v[1].body.token === "123456", v[1] && JSON.stringify(v[1].body));
    check("(e) …signs in, and the confirm page closes", !!w.sessionStorage.getItem("cpl_sb") && !w.document.querySelector("[data-rsi-confirm]"));
  }
  {
    const w = win({ spent: true });
    await ticks(2);
    w.document.querySelector("[data-rsi-confirm-go]").click();
    await ticks(6);
    w.document.querySelector("[data-rsi-send]").click();
    await ticks(4);
    const otp = w.__calls.filter((c) => /\/auth\/v1\/otp/.test(c.url));
    check("(d) Send a new code sends the same OTP email to the address", otp.length === 1 && otp[0].body.email === EMAIL, otp.length);
  }

  // ── (f) no confirm address, no page ──
  {
    const w = win({ hash: "#exhibits" });
    await ticks(2);
    check("(f) another address renders no confirm page", !w.document.querySelector("[data-rsi-confirm]"));
  }

  // ── the template the PR names never asks for ConfirmationURL ──
  {
    const css = (SIGNIN.match(/cobi-rsi-confirm[^"]*\{[^}]*\}/g) || []).join("\n");
    check("(ui) the confirm page's CSS uses tokens, no raw hex outside fallbacks", !/:\s*#[0-9a-f]{3,6}/i.test(css), css.slice(0, 200));
  }

  let fail = 0;
  for (const [n, ok, d] of results) {
    console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  (" + d + ")"));
    if (!ok) fail++;
  }
  console.log(`\n${results.length - fail}/${results.length} passed`);
  process.exit(fail ? 1 : 0);
})().catch(function (e) { console.error("FATAL", e); process.exit(1); });
