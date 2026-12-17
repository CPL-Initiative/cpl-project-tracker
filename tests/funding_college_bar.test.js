// The college's CPL landing page in a bottom bar on the public funding page (Sam, 2026-11-25). What fails without it:
//
//   B1  a name opens the bar again (Sam, 2026-12-17: the name is plain text and opens the row's detail).
//   B2  the landing page is no longer linked from the Minimum Conditions line.
//   B3  a name without a page on file, or the COBI tab's table, lost its toggle.
//   B4  the bar's top row: the college, How to Configure the College Landing Page (the Contents video link),
//       Configure Landing Page in MAP (MAP's sign-in), Close; the frame loads the page; Escape closes and the name
//       gets focus back.
//   B5  the grip resizes within 160px and the window, by keys.
//   B6  a non-https address reaches the frame.
//   B7  the As of / Ver. label shows to a reader who is not signed in (Sam, 2026-11-25: hide it on the public view).
//
// Run from repo root: `npm test` (or `node tests/funding_college_bar.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const H = require("./lib/cpl_funding_harness.js");
const { check, finish } = H;

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("funding-model/index.html");
const URL_A = "https://cpldashboardcccco.azurewebsites.net/laney";

function page() {
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/funding-model/" });
  const w = dom.window;
  w.CPL_FUNDING_NO_REMOTE = true;
  w.scrollTo = function () {}; w.scrollBy = function () {};
  w.Element.prototype.scrollIntoView = function () {};
  ["cpl_funding_data.js", "funding_model_payload.js", "cpl_funding.js"].forEach((f) => w.eval(read(f)));
  const T = w.CPL_FUNDING_TAB;
  Array.from(w.document.querySelectorAll("script:not([src])")).forEach((s) => w.eval(s.textContent));
  T._setShared({ participationDeadline: "2099-11-01" });
  T._setElig({ coordOk: true, coord: {}, asOf: "2026-11-01",
    contacts: [{ college: "Laney", cpl_coordinator: "x", landing_page_url: URL_A },
               { college: "Butte", cpl_coordinator: "x", landing_page_url: "javascript:alert(1)" }] });
  w.eval(read("funding-model/college_bar.js"));
  T.render();
  return { w, doc: w.document, T, B: w.CPL_COLLEGE_BAR };
}
const click = (w, el) => el && el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
const rowOf = (doc, name) => Array.from(doc.querySelectorAll("#cplFundTable tr.cplfund-row")).filter((tr) => {
  const n = tr.querySelector(".cplfund-instname"); return n && n.textContent.trim() === name; })[0];

{
  // Sam, 2026-12-17: the name no longer opens the bar. It reads as plain text in the page's own color and opens the
  // row's detail; the landing page stays one press away on the Minimum Conditions line. The bar itself still works.
  const { w, doc, B } = page();
  let tr = rowOf(doc, "Laney");
  check("B1a: a name with a page on file is the row toggle now, never the landing-page link",
    !!tr && !tr.querySelector(".cf-lpname") && tr.querySelector(".cplfund-caret").getAttribute("aria-expanded") === "false" &&
    !tr.querySelector("button.cf-chev"));
  click(w, tr.querySelector(".cplfund-caret"));
  tr = rowOf(doc, "Laney");
  check("B1b: pressing the name opens the row's detail and leaves the bar closed", !B.isOpen() && tr.classList.contains("cplfund-open"));
  check("B2: the landing page is still linked on the Minimum Conditions line",
    Array.from(doc.querySelectorAll(".cf-cond-who a")).some((a) => a.getAttribute("href") === URL_A));
  check("B1c: opened directly, the bar shows the page", B.open(URL_A, "Laney") !== false && B.isOpen() &&
    doc.querySelector("#collegeBar .cbar-frame").getAttribute("src") === URL_A);
  const bar = doc.getElementById("collegeBar");
  const links = Array.from(bar.querySelectorAll(".cbar-top a")).map((a) => a.textContent + "=" + a.getAttribute("href"));
  check("B4a: the top row names the college and carries the two links and Close (" + links.join(" | ") + ")",
    /^Laney/.test(bar.querySelector(".cbar-title").textContent) &&
    links[0] === "How to Configure the College Landing Page=" + doc.getElementById("training-link").getAttribute("href") &&
    links[1] === "Configure Landing Page in MAP=https://mappingarticulatedpathways.azurewebsites.net/modules/security/Login.aspx" &&
    !!bar.querySelector(".cbar-close") && bar.querySelectorAll(".cbar-top a[target=_blank]").length === 2);
  check("B5a: it opens on 65% of the window (" + B.height() + " of " + w.innerHeight + ")", B.height() === Math.round(w.innerHeight * 0.65));
  const grip = bar.querySelector(".cbar-grip");
  B.setHeight(400);
  grip.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
  const up = B.height();
  grip.dispatchEvent(new w.KeyboardEvent("keydown", { key: "End", bubbles: true }));
  const low = B.height();
  grip.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Home", bubbles: true }));
  check("B5: the grip resizes by keys, from 160px to the window (" + up + "," + low + "," + B.height() + ")",
    up === 460 && low === 160 && B.height() === w.innerHeight);
  bar.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  check("B4b: Escape closes it", !B.isOpen());
  const butte = rowOf(doc, "Butte");
  check("B6: Butte's name is the row toggle too", !!butte && !butte.querySelector(".cf-lpname") &&
    butte.querySelector(".cplfund-caret").getAttribute("aria-expanded") === "false");
  check("B6b: the bar refuses a non-https address", B.open("javascript:alert(1)", "X") === false);
  const ver = doc.querySelector(".cplh-end > .ver");
  check("B7: signed out, the As of / Ver. label is hidden", !!ver && ver.hidden === true);
}
{
  const { window } = H.freshDom();
  const doc = H.boot(window);
  window.CPL_FUNDING_TAB.render();
  check("B3: the COBI tab's names stay the row toggle", doc.querySelectorAll(".cf-lpname").length === 0 &&
    doc.querySelectorAll(".cplfund-caret[aria-expanded]").length > 0);
}

finish();
