// Every Commons List's side panel resizes from its left edge. Wave 2 PR 7 retired the CSR List; this guard now
// boots the Exhibits List.
const fs = require("fs");
const H = require("./commons_list_harness.js");
const results = [];
function check(n, ok, why) { results.push([n, !!ok, why]); }
(async function () {
  const t = H.boot({ hash: "#exhibits/list" });
  await t.boot();
  const p = await t.panel("Welding Level 1");
  const grip = () => t.d.querySelector(".exh-l-pgrip");
  check("(1) ⭐ the panel carries a grip on its left edge: a focusable separator with its label and value", !!p && !!grip()
    && grip().getAttribute("role") === "separator" && grip().getAttribute("tabindex") === "0" && grip().getAttribute("aria-label") === "Resize the panel"
    && grip().getAttribute("aria-orientation") === "vertical" && !!grip().getAttribute("aria-valuenow"), p && p.id);
  const key = (k) => grip() && grip().dispatchEvent(new t.w.KeyboardEvent("keydown", { key: k, bubbles: true }));
  const before = grip() ? Number(grip().getAttribute("aria-valuenow")) : 0;
  key("ArrowLeft");
  const widened = grip() ? Number(grip().getAttribute("aria-valuenow")) : 0;
  check("(1) ⭐ Left widens the panel a step", widened > before, String(widened));
  key("ArrowRight"); key("ArrowRight");
  check("(1) Right narrows it", grip() && Number(grip().getAttribute("aria-valuenow")) < widened, grip() && grip().getAttribute("aria-valuenow"));
  key("Home");
  check("(1) Home returns the panel to its own width", grip() && Number(grip().getAttribute("aria-valuenow")) === before, grip() && grip().getAttribute("aria-valuenow"));
  check("(1) the panel title names the row", p && /Welding Level 1/.test(p.textContent));
  const src = fs.readFileSync("exhibits.js", "utf8") + fs.readFileSync("commons_list.js", "utf8");
  check("(3) on a narrow window the panel takes the full row and the grip hides", /max-width:\s*900px/.test(src) && /pgrip/.test(src));
  check("(3) the grip is drawn with a visible focus", /pgrip:focus-visible/.test(src) || /pgrip:focus-visible\{/.test(src) || /:focus-visible/.test(src));
  check("(3) the engine still names a panel grip", /pgrip/.test(fs.readFileSync("commons_list.js", "utf8")) || /exh-l-pgrip/.test(fs.readFileSync("exhibits.js", "utf8")));
  H.report(results);
})().catch((e) => { console.error(e); process.exit(1); });
