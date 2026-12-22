// The top of every Commons view folds as one, and stays folded. Wave 2 PR 7 retired the CSR List; this guard now
// boots the Exhibits List and still reads the remaining Commons tabs' fold wiring.
const fs = require("fs");
const H = require("./commons_list_harness.js");
const results = [];
function check(n, ok, why) { results.push([n, !!ok, why]); }
const txt = H.txt;
(async function () {
  const t = H.boot({ hash: "#exhibits/list" });
  await t.boot();
  const word = () => t.d.getElementById("exh-fold-w");
  const fold = () => t.d.getElementById("exh-fold");
  check("(1) the line offers Hide the top, open on a first visit", !!word() && txt(word()) === "Hide the top", word() && txt(word()));
  word().click(); await H.settle(); await H.settle();
  check("(1) ⭐ one press folds the summary", fold() && fold().hidden);
  check("(1) the word then reads Show the top", txt(word()) === "Show the top");
  check("(1) ⭐ the choice is stored once for every Commons view", t.w.localStorage.getItem("cplCommonsTopFolded") === "1");
  word().click(); await H.settle(); await H.settle();
  check("(1) Show the top brings it all back", fold() && !fold().hidden && t.w.localStorage.getItem("cplCommonsTopFolded") === "0");
  const u = H.boot({ hash: "#exhibits/list", local: { cplCommonsTopFolded: "1" } });
  await u.boot();
  check("(2) ⭐ a new visit opens with the top folded", u.d.getElementById("exh-fold").hidden && txt(u.d.getElementById("exh-fold-w")) === "Show the top");
  const tabs = { "exhibits.js": "exh-fold", "program_requirements.js": "prl-fold", "coci_lookup.js": "ccl-fold" };
  Object.keys(tabs).forEach((f) => {
    const src = fs.readFileSync(f, "utf8");
    check("(3) " + f + " reads the stored fold as a visit starts and passes its top", /CPL_COMMONS_LIST\.topFolded/.test(src)
      && new RegExp('foldId: "' + tabs[f] + '"').test(src));
  });
  check("(3) the retired CSR module is gone", !fs.existsSync("canonical_subj4.js"));
  check("(3) the retired Common CR Reference module is gone", !fs.existsSync("cr_reference.js"));
  check("(3) the Exhibits fold word is the engine's Hide the top", /Hide the top|Show the top/.test(txt(word())));
  H.report(results);
})().catch((e) => { console.error(e); process.exit(1); });
