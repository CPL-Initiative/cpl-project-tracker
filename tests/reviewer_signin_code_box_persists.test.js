// The sign-in code box stays until it has done its job — jsdom test.
//
// Sam's live test of the new Magic Link email (2026-12-11) found two faults:
//  1. Supabase now sends an 8-digit code, and the box said "6-digit code", so a person could stop typing at 6.
//  2. After a failed try the code box disappeared. The address it was for lived only on the mount record; a tab
//     that rebuilds its pane mounts into a new element, mountInto() made a fresh record with no codeFor, and the
//     box was gone.
//
// Guards:
//  (a) an 8-digit code is accepted and posted to verify as typed;
//  (b) no rendered text, and no string in the source, gives the code a digit count;
//  (c) a failed verify keeps the box, clears the typed code and shows the error;
//  (d) a new mount (a new element, or the script loaded afresh in the same tab) shows the box for the same address;
//  (e) sessionStorage holds only the address and the time, never the code or a token;
//  (f) the box is gone after sign-in, after "Use a different email", and once the 15 minutes have passed;
//      sending to another address moves the box to that address.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const SIGNIN = fs.readFileSync(path.join(ROOT, "reviewer_signin.js"), "utf8");
const SESSION = fs.readFileSync(path.join(ROOT, "cpl_session.js"), "utf8");
const KEY = "cpl_rsi_code_for";

const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }
const tick = () => new Promise((r) => setTimeout(r, 0));
async function ticks(n) { for (let i = 0; i < (n || 4); i++) await tick(); }

function b64url(o) { return Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }
const EMAIL = "sam@rccd.edu";
const OTHER = "ashley@rccd.edu";
const TOKEN = b64url({ alg: "HS256", typ: "JWT" }) + "." + b64url({ email: EMAIL, role: "authenticated" }) + ".c2ln";

function win(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><body><div id="m"></div></body>', { url: "https://example.org/dash.html", runScripts: "dangerously" });
  const w = dom.window;
  w.__calls = [];
  w.__verifyOk = opts.verifyOk !== false;
  w.fetch = function (url, init) {
    w.__calls.push({ url: String(url), body: init && init.body ? JSON.parse(init.body) : null });
    if (/auth\/v1\/otp/.test(url)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
    if (/auth\/v1\/verify/.test(url)) {
      if (!w.__verifyOk) return Promise.resolve({ ok: false, status: 403, json: () => Promise.resolve({ error_code: "otp_expired" }) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ access_token: TOKEN, token_type: "bearer", expires_in: 3600, refresh_token: "rt1", user: { email: EMAIL } }) });
    }
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
  };
  w.eval(SESSION);
  w.eval(SIGNIN);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}

async function sendLink(w, el, email) {
  w.CPL_REVIEWER_SIGNIN.mountInto(el, { title: "Sign in" });
  const em = el.querySelector("[data-rsi-email]");
  em.value = email || EMAIL;
  em.dispatchEvent(new w.Event("input"));
  el.querySelector("[data-rsi-send]").click();
  await ticks();
}
async function enterCode(w, el, code) {
  const box = el.querySelector("[data-rsi-code]");
  if (!box || !el.querySelector("[data-rsi-verify]")) return;
  box.value = code;
  box.dispatchEvent(new w.Event("input"));
  el.querySelector("[data-rsi-verify]").click();
  await ticks();
}
function codeLabel(el) {
  const box = el.querySelector("[data-rsi-code]");
  const lab = box && box.id ? el.querySelector('label[for="' + box.id + '"]') : null;
  return lab ? lab.textContent : "";
}
// A tab that rebuilds its pane: the old host leaves the page and a new one is mounted.
function rebuild(w, old) {
  old.remove();
  const el = w.document.createElement("div");
  w.document.body.appendChild(el);
  w.dispatchEvent(new w.Event("cpl-tab-activated"));   // prunes the old record
  w.CPL_REVIEWER_SIGNIN.mountInto(el, { title: "Sign in" });
  return el;
}

(async function () {
  // ── (a) an 8-digit code goes to verify as typed ──
  {
    const w = win();
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "12345678");
    const call = w.__calls.find((c) => /\/auth\/v1\/verify$/.test(c.url));
    check("(a) an 8-digit code posts to verify", !!call && call.body && call.body.token === "12345678" && call.body.email === EMAIL, call && JSON.stringify(call.body));
    check("(a) …and signs in", /Signed in/.test(el.textContent));
  }

  // ── (b) no digit count anywhere a person reads ──
  {
    const w = win({ verifyOk: false });
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    check("(b) the code label names a sign-in code", /^Sign-in code from the email to /.test(codeLabel(el)), codeLabel(el));
    await enterCode(w, el, "12ab");
    const bad = (el.querySelector("[data-rsi-msg]") || {}).textContent || "";
    check("(b) the format error asks for the sign-in code", /sign-in code/i.test(bad), bad);
    await enterCode(w, el, "99999999");
    const txt = el.textContent;
    check("(b) no rendered text gives a digit count", !/\b\d+-digit\b|six-digit|eight-digit/i.test(txt), txt);
    // the confirm page's fallback
    const c = win({ verifyOk: false });
    c.location.hash = "#signin-confirm?email=" + encodeURIComponent(EMAIL);
    c.CPL_REVIEWER_SIGNIN._renderConfirm();
    check("(b) the confirm page's code box gives no digit count", !/\b\d+-digit\b|six-digit/i.test(c.document.body.textContent), c.document.body.textContent.slice(0, 300));
    const strings = SIGNIN.match(/"(?:[^"\\]|\\.)*"/g) || [];
    check("(b) no string in reviewer_signin.js says 6-digit", !strings.some((x) => /\b\d+-digit\b|six-digit/i.test(x)));
  }

  // ── (c) a failed verify keeps the box, clears the typed code, shows the error ──
  {
    const w = win({ verifyOk: false });
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "87654321");
    const box = el.querySelector("[data-rsi-code]");
    const msg = el.querySelector("[data-rsi-msg]");
    check("(c) after a failed verify the code box is still there", !!box && !!el.querySelector("[data-rsi-verify]"));
    check("(c) …for the same address", codeLabel(el).indexOf(EMAIL) >= 0, codeLabel(el));
    check("(c) …with the typed code cleared", !!box && box.value === "", box && box.value);
    check("(c) …and the error shown", !!msg && /did not work/i.test(msg.textContent) && /err/.test(msg.className), msg && msg.textContent);
    // a re-render after the failure (tab activation) keeps it too
    w.dispatchEvent(new w.Event("cpl-tab-activated"));
    check("(c) a re-render after the failure keeps the box", !!el.querySelector("[data-rsi-code]"));
    // a second failed try still keeps it
    await enterCode(w, el, "11112222");
    check("(c) a second failed try keeps the box", !!el.querySelector("[data-rsi-code]") && w.__calls.filter((x) => /verify/.test(x.url)).length === 2);
  }

  // ── (d) a new mount brings the box back for the same address ──
  {
    const w = win({ verifyOk: false });
    let el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "87654321");
    el = rebuild(w, el);
    check("(d) a tab that rebuilds its pane shows the code box again", !!el.querySelector("[data-rsi-code]"));
    check("(d) …for the same address", codeLabel(el).indexOf(EMAIL) >= 0, codeLabel(el));
    // the script loaded afresh in the same browser tab: nothing but sessionStorage survives
    w.eval(SIGNIN);
    const fresh = w.document.createElement("div");
    w.document.body.appendChild(fresh);
    w.CPL_REVIEWER_SIGNIN.mountInto(fresh, { title: "Sign in" });
    check("(d) a fresh load in the same tab reads the pending address back", !!fresh.querySelector("[data-rsi-code]") && codeLabel(fresh).indexOf(EMAIL) >= 0, codeLabel(fresh));
    w.__verifyOk = true;
    await enterCode(w, fresh, "12345678");
    const call = w.__calls.filter((c) => /verify/.test(c.url)).pop();
    check("(d) …and a code entered there verifies against that address", !!call && call.body.email === EMAIL && /Signed in/.test(fresh.textContent));
  }

  // ── (e) only the address and the time are stored ──
  {
    const w = win({ verifyOk: false });
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "87654321");
    const raw = w.sessionStorage.getItem(KEY) || "";
    let rec = null; try { rec = JSON.parse(raw); } catch (e) { /* fails below */ }
    check("(e) the pending record holds exactly email and at", !!rec && Object.keys(rec).sort().join(",") === "at,email" && rec.email === EMAIL && typeof rec.at === "number", raw);
    check("(e) …never the code", raw.indexOf("87654321") < 0);
    const all = Object.keys(w.sessionStorage).map((k) => w.sessionStorage.getItem(k)).join("|") + Object.keys(w.localStorage).map((k) => w.localStorage.getItem(k)).join("|");
    check("(e) no storage anywhere holds the typed code", all.indexOf("87654321") < 0);
  }

  // ── (f) gone after success, cancel, another address, and the time limit ──
  {
    const w = win();
    let el = w.document.getElementById("m");
    await sendLink(w, el);
    await enterCode(w, el, "12345678");
    check("(f) after sign-in the pending record is cleared", !w.sessionStorage.getItem(KEY));
    w.CPL_REVIEWER_SIGNIN.signOut();
    el = rebuild(w, el);
    check("(f) …and signing out later shows no stale code box", !el.querySelector("[data-rsi-code]"));
  }
  {
    const w = win();
    let el = w.document.getElementById("m");
    await sendLink(w, el);
    const cancel = el.querySelector("[data-rsi-codecancel]");
    check("(f) a Use a different email control sits under the box, a button", !!cancel && cancel.tagName === "BUTTON" && cancel.textContent === "Use a different email");
    if (cancel) cancel.click();
    check("(f) Use a different email removes the box", !el.querySelector("[data-rsi-code]"));
    check("(f) …and clears the pending record", !w.sessionStorage.getItem(KEY));
    check("(f) …and leaves the email box ready", !!el.querySelector("[data-rsi-email]") && el.querySelector("[data-rsi-email]").value === "");
    el = rebuild(w, el);
    check("(f) …and a new mount does not bring it back", !el.querySelector("[data-rsi-code]"));
  }
  {
    const w = win();
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    await sendLink(w, el, OTHER);
    check("(f) sending to another address moves the box to that address", codeLabel(el).indexOf(OTHER) >= 0 && codeLabel(el).indexOf(EMAIL) < 0, codeLabel(el));
  }
  {
    const w = win();
    let el = w.document.getElementById("m");
    await sendLink(w, el);
    const ttl = w.CPL_REVIEWER_SIGNIN.PENDING_TTL_MS;
    check("(f) the time limit is about 15 minutes", ttl === 15 * 60 * 1000, ttl);
    w.sessionStorage.setItem(KEY, JSON.stringify({ email: EMAIL, at: Date.now() - (14 * 60 * 1000) }));
    el = rebuild(w, el);
    check("(f) at 14 minutes the box is still there", !!el.querySelector("[data-rsi-code]"));
    w.sessionStorage.setItem(KEY, JSON.stringify({ email: EMAIL, at: Date.now() - (16 * 60 * 1000) }));
    el = rebuild(w, el);
    check("(f) past 15 minutes the box is gone", !el.querySelector("[data-rsi-code]"));
    check("(f) …and the expired record is cleared", !w.sessionStorage.getItem(KEY));
  }
  {
    // the box is open, the time runs out, then Verify: nothing is sent and the person is told to send a new code
    const w = win();
    const el = w.document.getElementById("m");
    await sendLink(w, el);
    w.sessionStorage.setItem(KEY, JSON.stringify({ email: EMAIL, at: Date.now() - (16 * 60 * 1000) }));
    await enterCode(w, el, "12345678");
    check("(f) a Verify after the time limit sends nothing", !w.__calls.some((c) => /verify/.test(c.url)));
    check("(f) …and says to send a new code", /send a new code/i.test((el.querySelector("[data-rsi-msg]") || {}).textContent || "") && !el.querySelector("[data-rsi-code]"));
  }

  let failed = 0;
  results.forEach(function (x) {
    console.log((x[1] ? "PASS " : "FAIL ") + x[0] + (x[1] || x[2] === undefined ? "" : "  [" + x[2] + "]"));
    if (!x[1]) failed++;
  });
  console.log("\n" + (results.length - failed) + "/" + results.length + " passed");
  process.exit(failed ? 1 : 0);
})().catch(function (e) { console.error("FATAL", e); process.exit(1); });
