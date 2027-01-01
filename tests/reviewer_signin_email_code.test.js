// The sign-in code from the email, beside the magic link — jsdom test.
//
// Sam, 2026-12-04: both of Terence's sign-in links that morning (9:07 and 9:26 AM PT) were verified within
// seconds from Microsoft addresses. Safe Links opens every link in a message before the person does, so the
// one-time link is spent when they click it (named as a risk in docs/session_8_handoff.md). A code typed by the
// person cannot be spent by a scanner, so the same email now also offers the code, and the sign-in box takes it.
//
// Guards:
//  (a) after "Email me a link" succeeds, a code box appears: a label tied to its input, inputmode numeric,
//      autocomplete one-time-code, a Verify control, and an aria-live status region;
//  (b) a typed code POSTs /auth/v1/verify with type "email" and the address the link went to;
//  (c) success stores the session the way the magic link does (cpl_session.js, the same keys and shape);
//  (d) failure says so in plain words and stores nothing;
//  (e) "Ask an approver" renders exactly as before;
//  (f) the new control follows the UI rules: an underlined word, 24px, :focus-visible, tokens, no glyphs.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const SIGNIN = fs.readFileSync(path.join(ROOT, "reviewer_signin.js"), "utf8");
const SESSION = fs.readFileSync(path.join(ROOT, "cpl_session.js"), "utf8");

const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }
const tick = () => new Promise((r) => setTimeout(r, 0));

function b64url(o) { return Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }
const EMAIL = "terence@rccd.edu";
const TOKEN = b64url({ alg: "HS256", typ: "JWT" }) + "." + b64url({ email: EMAIL, role: "authenticated" }) + ".c2ln";

function win(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><body><div id="m"></div></body>', { url: "https://example.org/dash.html", runScripts: "dangerously" });
  const w = dom.window;
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  w.__calls = [];
  w.fetch = function (url, init) {
    w.__calls.push({ url: String(url), method: init && init.method, headers: init && init.headers, body: init && init.body ? JSON.parse(init.body) : null });
    if (/auth\/v1\/otp/.test(url)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
    if (/auth\/v1\/verify/.test(url)) {
      if (opts.verifyThrows) return Promise.reject(new Error("offline"));
      if (opts.verifyOk === false) return Promise.resolve({ ok: false, status: 403, json: () => Promise.resolve({ code: 403, error_code: "otp_expired", msg: "Token has expired or is invalid" }) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ access_token: TOKEN, token_type: "bearer", expires_in: 3600, refresh_token: "rt1", user: { email: EMAIL } }) });
    }
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
  };
  w.eval(SESSION);
  w.eval(SIGNIN);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}

async function sendLink(w, el, door) {
  w.CPL_REVIEWER_SIGNIN.mountInto(el, { title: "Sign in", door: !!door });
  if (door) el.querySelector("[data-rsi-uselink]").click();
  const em = el.querySelector("[data-rsi-email]");
  em.value = EMAIL;
  em.dispatchEvent(new w.Event("input"));
  el.querySelector("[data-rsi-send]").click();
  await tick(); await tick();
}

async function enterCode(w, el, code) {
  const box = el.querySelector("[data-rsi-code]");
  if (!box || !el.querySelector("[data-rsi-verify]")) return;   // no code box: the checks below fail by name
  box.value = code;
  box.dispatchEvent(new w.Event("input"));
  el.querySelector("[data-rsi-verify]").click();
  await tick(); await tick(); await tick();
}

(async function () {
  // ── (a) the code box appears after the link is sent, and not before ──
  {
    const w = win();
    const el = w.document.getElementById("m");
    w.CPL_REVIEWER_SIGNIN.mountInto(el, { title: "Sign in" });
    check("(a) no code box before a link is sent", !el.querySelector("[data-rsi-code]"));
    await sendLink(w, el);
    const box = el.querySelector("[data-rsi-code]");
    check("(a) after Email me a link, a code box appears", !!box);
    const lab = box && box.id ? el.querySelector('label[for="' + box.id + '"]') : null;
    check("(a) a label is tied to the code input", !!lab && /code/i.test(lab.textContent), lab && lab.textContent);
    check("(a) the input asks for numbers", box && box.getAttribute("inputmode") === "numeric");
    check("(a) the input autocompletes a one-time code", box && box.getAttribute("autocomplete") === "one-time-code");
    const v = el.querySelector("[data-rsi-verify]");
    check("(a) a Verify control sits beside it, a button", !!v && v.tagName === "BUTTON" && v.textContent.trim() === "Verify");
    const live = el.querySelector("[data-rsi-msg]");
    check("(a) the status line is an aria-live region", !!live && live.getAttribute("aria-live") === "polite");
    check("(a) the sent message names the code in plain words, with no glyph",
      /code/i.test(live.textContent) && !/[✓✔⚠]/u.test(live.textContent), live.textContent);
  }

  // ── (b) a typed code posts verify with type email ──
  {
    const w = win();
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "123456");
    const call = w.__calls.find((c) => /\/auth\/v1\/verify$/.test(c.url));
    check("(b) the code POSTs /auth/v1/verify", !!call && call.method === "POST", call && call.url);
    check("(b) with type email, the address the link went to and the typed token",
      !!call && call.body && call.body.type === "email" && call.body.email === EMAIL && call.body.token === "123456", call && JSON.stringify(call.body));
    check("(b) with the public key as apikey, and no Authorization", !!call && call.headers && call.headers.apikey === w.CPL_API.key && !("Authorization" in call.headers));

    // ── (c) success stores the session as the magic link does ──
    const stored = JSON.parse(w.sessionStorage.getItem("cpl_sb") || "null");
    check("(c) success stores the session in cpl_sb", !!stored && stored.access_token === TOKEN && stored.refresh_token === "rt1");
    check("(c) …with the address read from the token", !!stored && stored.email === EMAIL);
    check("(c) …and shares it with the browser's other tabs, as the magic link does", !!w.localStorage.getItem("cpl_sb"));

    const m = win();
    m.location.hash = "#access_token=" + TOKEN + "&refresh_token=rt1&expires_in=3600&token_type=bearer";
    m.CPL_SESSION.consumeAuthHash();
    const viaLink = JSON.parse(m.sessionStorage.getItem("cpl_sb") || "null");
    const keys = (o) => Object.keys(o || {}).sort().join(",");
    check("(c) the stored record has the magic link's exact shape", !!viaLink && keys(viaLink) === keys(stored), keys(viaLink) + " vs " + keys(stored));
    check("(c) the box now shows the signed-in address", /Signed in/.test(el.textContent) && el.textContent.indexOf(EMAIL) >= 0);
  }

  // ── (d) failure: plain words, nothing stored ──
  {
    const w = win({ verifyOk: false });
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "654321");
    const msg = el.querySelector("[data-rsi-msg]");
    check("(d) a rejected code stores nothing", !w.sessionStorage.getItem("cpl_sb") && !w.localStorage.getItem("cpl_sb"));
    check("(d) …and says so in plain words", !!msg && /did not work/i.test(msg.textContent) && /err/.test(msg.className), msg && msg.textContent);
    check("(d) …without the server's jargon or status code", !!msg && !/otp_expired|Token has|403/.test(msg.textContent));
    check("(d) …and the code box stays for another try", !!el.querySelector("[data-rsi-code]") && !!el.querySelector("[data-rsi-verify]") && el.querySelector("[data-rsi-verify]").disabled === false);
  }
  {
    const w = win({ verifyThrows: true });
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "654321");
    const msg = el.querySelector("[data-rsi-msg]");
    check("(d) an offline verify stores nothing and says it could not reach the service",
      !w.sessionStorage.getItem("cpl_sb") && /could not reach/i.test(msg.textContent), msg.textContent);
  }
  {
    const w = win();
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "12ab");
    check("(d) a code that is not digits sends nothing and asks for the code",
      !w.__calls.some((c) => /auth\/v1\/verify/.test(c.url)) && /code/i.test(el.querySelector("[data-rsi-msg]").textContent));
  }

  // ── (e) Ask an approver renders exactly as before ──
  {
    const w = win();
    const el = w.document.getElementById("m");
    w.CPL_REVIEWER_SIGNIN.mountInto(el, { title: "Sign in", door: true });
    const row = el.querySelector(".cobi-rsi-row");
    check("(e) the door's row is unchanged",
      row && row.outerHTML === '<div class="cobi-rsi-row"><input type="email" class="cobi-rsi-in" placeholder="you@rccd.edu" autocomplete="email" data-rsi-email="" aria-label="Your reviewer email address"><button type="button" class="cobi-rsi-go" data-rsi-ask="">Ask an approver</button></div>',
      row && row.outerHTML);
    check("(e) …the link stays one click away, unchanged",
      el.querySelector("[data-rsi-uselink]").outerHTML === '<button type="button" class="cobi-rsi-alt" data-rsi-uselink="">Use an email link instead</button>');
    check("(e) …and no code box shows at the door before a link is sent", !el.querySelector("[data-rsi-code]"));
    await sendLink(w, el, true);
    const ask = el.querySelector("[data-rsi-ask]");
    check("(e) after a link is sent, Ask an approver is still there", !!ask && ask.textContent === "Ask an approver" && ask.className === "cobi-rsi-go");
  }

  // ── (f) the UI rules ──
  {
    const w = win();
    const css = (w.document.getElementById("cobi-rsi-css") || {}).textContent || "";
    const rule = (sel) => { const i = css.indexOf(sel + "{"); return i < 0 ? "" : css.slice(i, css.indexOf("}", i)); };
    const v = rule(".cobi-rsi-verify");
    check("(f) Verify is an underlined word: no border, no fill, 24px",
      /text-decoration:underline/.test(v) && /border:0/.test(v) && /background:none/.test(v) && /min-height:24px/.test(v), v);
    check("(f) the code input and Verify show keyboard focus", /\.cobi-rsi-verify:focus-visible/.test(css) && /\.cobi-rsi-code:focus-visible/.test(css));
    const code = rule(".cobi-rsi-code");
    check("(f) the code box uses tokens and no bare hex", !!code && !/:\s*#[0-9a-f]{3,6}/i.test(code) && /var\(--/.test(code), code);
    check("(f) no glyph in any message the sign-in box says", !/["'][^"']*[✓✔⚠][^"']*["']/u.test(SIGNIN.slice(SIGNIN.indexOf("function renderMount"))));
  }

  let failed = 0;
  results.forEach(function (x) {
    console.log((x[1] ? "PASS " : "FAIL ") + x[0] + (x[1] || x[2] === undefined ? "" : "  [" + x[2] + "]"));
    if (!x[1]) failed++;
  });
  console.log("\n" + (results.length - failed) + "/" + results.length + " passed");
  process.exit(failed ? 1 : 0);
})().catch(function (e) { console.error("FATAL", e); process.exit(1); });
