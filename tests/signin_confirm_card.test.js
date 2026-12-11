// The #signin-confirm page is a sign-in card on a scrim (Sam, 2026-12-11), not bare text on the glass --surface.
//
// Guards, read from the CSS reviewer_signin.js injects (jsdom has no layout, so the rules are the evidence):
//  (a) the overlay is a scrim, never the translucent --surface the page washed through;
//  (b) the box is a solid card: --surface-opaque, padding, border, radius and shadow;
//  (c) the overlay uses the UI sans-serif font;
//  (d) Sign in is a filled primary button (--cobalt fill, --on-accent text, no underline, 44px tall) with a focus ring;
//  (e) the page still renders its heading, the email and the Sign in control inside the card.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const SIGNIN = fs.readFileSync(path.join(ROOT, "reviewer_signin.js"), "utf8");
const SESSION = fs.readFileSync(path.join(ROOT, "cpl_session.js"), "utf8");

const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }

const dom = new JSDOM('<!doctype html><body><div id="m"></div></body>', {
  url: "https://example.org/cobi/index.html#signin-confirm?token_hash=pkce_abc&type=email&email=" + encodeURIComponent("t@rccd.edu"),
  runScripts: "dangerously",
});
const w = dom.window;
w.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
w.eval(SESSION);
w.eval(SIGNIN);
w.document.dispatchEvent(new w.Event("DOMContentLoaded"));

const css = Array.from(w.document.querySelectorAll("style")).map((s) => s.textContent).join("\n");
function rule(sel) {
  const i = css.indexOf(sel + "{");
  if (i < 0) return "";
  return css.slice(i + sel.length + 1, css.indexOf("}", i));
}

const overlay = rule(".cobi-rsi-confirm");
check("(a) overlay background is the scrim", /background:var\(--scrim/.test(overlay), overlay);
check("(a) overlay is not the glass --surface", !/background:var\(--surface[,)]/.test(overlay), overlay);
check("(a) overlay centers the card", /align-items:center/.test(overlay) && /justify-content:center/.test(overlay), overlay);

const box = rule(".cobi-rsi-confirm-box");
check("(b) card background is --surface-opaque", /background:var\(--surface-opaque/.test(box), box);
check("(b) card has padding", /padding:/.test(box), box);
check("(b) card has a border", /border:1px solid/.test(box), box);
check("(b) card has a radius", /border-radius:\s*\d/.test(box), box);
check("(b) card has a shadow", /box-shadow:/.test(box), box);

check("(c) overlay uses the UI sans-serif", /font-family:'Source Sans 3',Arial,sans-serif/.test(overlay), overlay);

const go = rule(".cobi-rsi-confirm-go");
check("(d) Sign in has a --cobalt fill", /background:var\(--cobalt/.test(go), go);
check("(d) Sign in text is --on-accent", /color:var\(--on-accent/.test(go), go);
check("(d) Sign in is not underlined", /text-decoration:none/.test(go) && !/underline/.test(go), go);
check("(d) Sign in is at least 44px tall", /min-height:44px/.test(go), go);
check("(d) Sign in has a radius", /border-radius:\s*\d/.test(go), go);
check("(d) Sign in keeps a focus ring", /\.cobi-rsi-confirm-go:focus-visible\{outline:2px solid/.test(css));

const page = w.document.querySelector("[data-rsi-confirm]");
const card = page && page.querySelector(".cobi-rsi-confirm-box");
check("(e) the page renders", !!page);
check("(e) the card holds the heading", !!card && !!card.querySelector(".cobi-rsi-confirm-h"));
check("(e) the card holds the email", !!card && /t@rccd\.edu/.test((card.querySelector("[data-rsi-confirm-email]") || {}).textContent || ""));
check("(e) the card holds Sign in", !!card && !!card.querySelector("[data-rsi-confirm-go]"));

let pass = 0;
for (const [n, ok, d] of results) { if (ok) pass++; else console.log("FAIL " + n + (d ? " :: " + d : "")); }
console.log(pass + "/" + results.length + " passed");
process.exit(pass === results.length ? 0 : 1);
