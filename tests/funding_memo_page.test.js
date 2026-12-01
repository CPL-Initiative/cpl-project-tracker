// tests/funding_memo_page.test.js
//
// The public guidance memo (funding-model/memo/), Sam 2026-10-21: "Add a link to
// the draft funding guidance memo on the funding table of contents. Don't refer
// to it as 'draft' since we'll finalize it before publishing."
//
// Guards: the page builds the tab's own memo (one source, never a copy), the
// funding page's Contents links it, and neither calls it a draft.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "funding-model", "memo", "index.html"), "utf8");
const page = fs.readFileSync(path.join(ROOT, "funding-model", "index.html"), "utf8");

const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/funding-model/memo/" });
const w = dom.window, doc = w.document;
w.CPL_FUNDING_NO_REMOTE = true;
w.scrollTo = function () {};
["cpl_funding_data.js", "college_short_names.js", "cpl_funding.js"].forEach(function (f) {
  w.eval(fs.readFileSync(path.join(ROOT, f), "utf8"));
});
Array.from(doc.querySelectorAll("script:not([src])")).forEach(function (s) { w.eval(s.textContent); });

const memo = doc.getElementById("memo");
const text = (memo.textContent || "").replace(/\s+/g, " ");
check("the page paints the tab's own memo", typeof w.CPL_FUNDING_TAB._buildMemo === "function" && memo.querySelectorAll("h2").length > 3);
check("the memo carries its heading and its fields", /MEMORANDUM/.test(text) && /TO:/.test(text) && /RE:/.test(text));
check("the memo opens with SB 135", /Senate Bill 135|SB 135/.test(text));
check("the memo's tables scroll in their own labeled region",
  Array.from(memo.querySelectorAll("table")).every(function (t) { return t.parentNode.getAttribute("role") === "region"; }));
check("every memo header cell carries a scope", Array.from(memo.querySelectorAll("th")).every(function (th) { return th.hasAttribute("scope"); }));
// axe landmark-unique (2026-10-26): two regions both named "Allocation table".
// Each is named for what its table holds, and no two share a name.
{
  const names = Array.from(memo.querySelectorAll(".tbl[role=region]")).map(function (r) { return r.getAttribute("aria-label") || ""; });
  check("each table region has its own name, for what it holds (" + names.join("; ") + ")",
    names.length >= 2 && new Set(names).size === names.length && names.includes("Allocation summary") &&
    names.includes("Max award by district and institution") && !names.includes("Allocation table"));
}
check("nothing on the memo page says draft", !/\bdraft\b/i.test(doc.body.textContent));
check("the page uses tokens, no raw hex outside :root",
  !/#[0-9A-Fa-f]{3,6}\b/.test(html.slice(html.indexOf(".memo h1"), html.indexOf("</style>"))));

// The link carries data-plink since 2026-10-25 (a curator renames its words on the page). Since 2026-10-28 (Sam:
// "Delete the TOC link to Guidance memo in Word and gray the Guidance memo link and add (TBA) to the link text--we
// will link to the CO memo once it is officially published") the item is a placeholder: no href, (TBA) after its
// words, gray, and the Word item is gone.
// Published 2026-12-01 as ESS 26-75 (Sam, S760): the item links the CO's PDF, in a new tab, with no (TBA).
const link = /<li class="toc-tail"><a id="memo-link" data-plink="memo" href="https:\/\/www\.cccco\.edu\/wp-content\/uploads\/2026\/12\/ess-26-75-credit-for-prior-learning-initiative-implementation-funding-2026-28-a11y\.pdf" target="_blank" rel="noopener">([^<]+)<\/a><\/li>/.exec(page);
check("the funding page's Contents links the published CO memo (ESS 26-75), with no (TBA)", !!link);
check("the Contents item does not call it a draft", link && !/draft/i.test(link[1]));
check("the Contents item reads in gray, never as a link", /\.toc \.toc-tba, \.toc \.toc-tba a\{color:var\(--text-muted\); text-decoration:none/.test(page));
check("the Contents no longer offers the memo in Word", !/memo-word-link/.test(page) && !/href="memo\/\?download=word"/.test(page));
check("the memo page carries a Word button wired to the tab's export",
  !!doc.getElementById("word-btn") && typeof w.CPL_FUNDING_TAB._downloadMemoDocx === "function" &&
  /download=word/.test(html) && /T\._downloadMemoDocx\(box\)/.test(html));

// The memo's status (Sam, 2026-10-21): set in the tab's Report view and saved
// with the scenario. Draft is the default; a tabled memo leaves this page.
{
  const T = w.CPL_FUNDING_TAB;
  check("a document's status defaults to draft", T._docStatus("memo") === "draft");
  T._setDocStatus("memo", "final");
  check("a status set to final reads back as final", T._docStatus("memo") === "final");
  check("a status the list does not hold is refused", (T._setDocStatus("memo", "bogus"), T._docStatus("memo") === "final"));
  T._setDocStatus("memo", "tabled");
  Array.from(doc.querySelectorAll("script:not([src])")).forEach(function (s) { w.eval(s.textContent); });
  check("a tabled memo leaves the public page and says so",
    doc.getElementById("memo").hidden && /not available/.test(doc.getElementById("memo-status").textContent));
  T._setDocStatus("memo", "draft");
  check("setting it back to draft clears the stored status", T._docStatus("memo") === "draft");
}

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
