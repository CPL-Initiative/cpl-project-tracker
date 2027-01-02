// Sierra's box over a COBI tab: how it reads. Sam's passes of 2026-08-17, 2026-08-21 and 2026-10-16 ("which still has the
// old format"; 2026-10-17, "busy and boxy") were made on My College's own box. That tab retired on January 1, 2027, and what
// they settled holds for the one box left, which CPL_CHAT.open() builds (cpl_chat.js).
//
// Each of these regresses in silence: nothing errors, the box only reads worse again.
//   (1) one name, with her mark; then the role row, the starters, the box and the one caution under it, in that order;
//   (2) words, never glyphs: who you are, the ratings, Copy;
//   (3) one white card, the box: the log draws no frame, keeps no empty height and grows to a cap; every control is a word;
//       only prose takes the measure cap, so a table or a course list has the width;
//   (4) the sheet is the widget's own: neither HTML carries a rule of it;
//   (5) the page follows her answer down as it grows, until the reader scrolls away.
// Who is asked first, and what is sent: cpl_chat_audience.test.js. Opening, closing and focus: sierra_one_cobi.test.js.
// Run from repo root: `npm test` (or `node tests/sierra_box_reads.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const CHAT = fs.readFileSync("cpl_chat.js", "utf8"), EMOJI = /\p{Extended_Pictographic}/u;
const NOTE = "Note: Sierra is in the development phase and may present incomplete or inaccurate information. "
  + "Please give a thumbs up or down and include a note if you notice an improvement to be made. "
  + "Please don't enter personal information; questions are logged to improve responses.";

const w = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-dashboard"><p>x</p></div></body></html>', { url: "https://example.org/", runScripts: "dangerously" }).window;
w.localStorage.setItem("cplSierraAudience.v1", "faculty");
w.sessionStorage.setItem("cplSierraAudienceOk.v1", "faculty");
w.fetch = () => new Promise(() => {});
w.requestAnimationFrame = (cb) => setTimeout(cb, 0);
const s = w.document.createElement("script"); s.textContent = CHAT; w.document.body.appendChild(s);
w.CPL_CHAT.open();

const doc = w.document, box = doc.querySelector(".cplchat.cplchat-full"), at = (sel) => box && box.querySelector(sel);
const after = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & 4));   // b follows a
const sheet = (id) => { const x = doc.getElementById(id); return x ? x.textContent : ""; };
const css = sheet("cplchat-aud-css"), dock = sheet("cplchat-dock-css"), sheets = [...doc.querySelectorAll("style")].map((x) => x.textContent).join("\n");
const rule = (sel) => (sheets.match(new RegExp("(^|\\n|')" + sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " ?\\{[^}]*\\}", "g")) || []).join(" ");

// ── (1) the order ──
check("(1) she opens over the tab, in one box", !!box && doc.querySelectorAll(".cplchat").length === 1);
const aud = at(".cplchat-audience"), starters = at(".cplchat-suggest"), input = at(".cplchat-input"), foot = at(".cplchat-foot"), name = at(".cplchat-dock-name");
check("⭐ (1) the role row, the starters, the box, then the caution", after(aud, starters) && after(starters, input) && after(input, foot));
check("⭐ (1) one name on show, Sierra AI, with the mark her answers carry, which a screen reader skips", !!name && name.textContent === "Sierra AI" && !!name.querySelector("svg") && name.querySelector("svg").parentNode.getAttribute("aria-hidden") === "true" &&
  name.querySelector("svg").querySelectorAll("path").length === (w.CPL_CHAT.SIERRA_MARK.match(/<path/g) || []).length && /cplchat-full \.cplchat-intro[^{]*\{ ?display:none/.test(dock), rule("html .cplchat.cplchat-full .cplchat-intro"));
check("⭐ (1) the caution is Sam's note, word for word, once, under the box", !!foot && foot.textContent === NOTE && box.textContent.split("development phase").length === 2, foot && foot.textContent);
check("(1) the older privacy line and her old description are gone", !doc.querySelector(".cplchat-full-note") && !/Ask her anything/.test(CHAT.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")));
check("(1) the button says Ask, as on the public page", !!at(".cplchat-send") && at(".cplchat-send").textContent === "Ask");

// ── (2) words ──
const found = (box.textContent.match(new RegExp(EMOJI.source, "gu")) || []), who = (w.CPL_CHAT.AUDIENCES || []).map((a) => a.label);
check("⭐ (2) no emoji anywhere in her box", !found.length, found.slice(0, 8));
check("(2) the role row says who you are, in words", who.join("|") === "Student / future student|Faculty|College administrator|Employer / industry|Civic leader" && box.querySelectorAll(".cplchat-aud-chip").length === 5, who);
check("⭐ (2) a rating is a word on the button and a sentence to a screen reader", /'up', 'Helpful'/.test(CHAT) && /'down', 'Not helpful'/.test(CHAT) && /This answer was helpful/.test(CHAT) && /This answer was not helpful/.test(CHAT));
check("(2) Copy is a word", /}, 'Copy'\);/.test(CHAT) && !/📋/.test(CHAT));

// ── (3) one card ──
const log = (css.match(/(^|\n)\.cplchat-log \{[^}]*\}/) || [""])[0], wrap = (css.match(/(^|\n)\.cplchat \{[^}]*\}/) || [""])[0], phone = (css.match(/@media \(max-width: ?600px\) \{[^\n]*/) || [""])[0];
check("⭐ (3) the log draws no frame, and no dark rule paints one back", !!log && !/border:/.test(log) && !/background:/.test(log) && !/\.cplchat-log \{ background/.test(css), log.trim());
check("⭐ (3) it has no fixed height and no floor, and grows to a cap, on a phone too", /max-height:/.test(log) && !/min-height: ?[1-9]/.test(log) && !/[^-]height: ?\d/.test(log) && /\.cplchat-log \{[^}]*max-height/.test(phone), [log.trim(), phone.slice(0, 160)]);
const pilled = [".cplchat-aud-chip", ".cplchat-chip", ".cplchat-fb-btn", ".cplchat-fb-copy", ".cplchat-dock-btn"].filter((sel) => { const r = rule(sel); return !r || /border:1px|border-radius:999px|border-radius:16px/.test(r) || !/border:0/.test(r); });
check("⭐ (3) every choice and control is a word, never a pill", !pilled.length, pilled);
check("⭐ (3) the box is the one white card", /background:var\(--surface-opaque\)/.test(rule(".cplchat-inputrow")) && /border-radius:20px/.test(rule(".cplchat-inputrow")) && /border:0/.test(rule(".cplchat-input")), rule(".cplchat-inputrow"));
check("(3) her answer is plain text, and the reader's question a tinted line", /background:transparent/.test(rule(".cplchat-bot .cplchat-bubble")) && /border:0/.test(rule(".cplchat-bot .cplchat-bubble")) && /background:var\(--surface-muted\)/.test(rule(".cplchat-user .cplchat-bubble")) && !/seal-blue/.test(rule(".cplchat-user .cplchat-bubble")));
check("⭐ (3) the measure cap is on prose alone, by the shared token, and the box has none", /\.cplchat-bubble > p[^{]*\{[^}]*max-width:var\(--cpl-measure,none\)/.test(css) && !!wrap && !/max-width: ?\d/.test(wrap), wrap.trim());

// ── (4) one sheet ──
["CPL_Dashboard.html", "index.html"].forEach((f) => { const h = fs.readFileSync(f, "utf8"); check("(4) " + f + " carries no rule of hers", !/\.cplchat[\w-]* ?\{/.test(h)); });

// ── (5) the follow ──
(async () => {
  const frame = () => new Promise((r) => setTimeout(r, 5)), C = w.CPL_CHAT;
  Object.defineProperty(box, "scrollHeight", { value: 2000, configurable: true });
  Object.defineProperty(box, "clientHeight", { value: 800, configurable: true });
  C._setStick(true); box.scrollTop = 0; C._scrollDown(); await frame();
  check("⭐ (5) her answer is followed to its end", box.scrollTop === 2000, box.scrollTop);
  C._setStick(false); box.scrollTop = 300; C._scrollDown(); await frame();
  check("⭐ (5) a reader who scrolled up to read again is not pulled back down", box.scrollTop === 300, box.scrollTop);
  C._setStick(true); C._scrollDown(); await frame();
  check("(5) asking again follows once more", box.scrollTop === 2000, box.scrollTop);

  let pass = 0;
  results.forEach(([n, ok, why]) => { if (ok) pass++; console.log((ok ? "  ok  " : "FAIL  ") + n + (ok || why === undefined ? "" : "\n        > " + JSON.stringify(why).slice(0, 700))); });
  console.log("\nsierra_box_reads.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})();
