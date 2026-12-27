// The top of every Commons view folds as one, and stays folded. Booted on the Programs List (tests/commons_list_harness.js),
// and reads the other Commons tabs' fold wiring.
const fs = require("fs");
const H = require("./commons_list_harness.js");
const results = [];
function check(n, ok, why) { results.push([n, !!ok, why]); }
const txt = H.txt;
(async function () {
  const t = H.boot({ hash: "#program-requirements/list" });
  await t.boot();
  const word = () => t.d.getElementById("prl-fold-w");
  const fold = () => t.d.getElementById("prl-fold");
  check("(1) the line offers Hide the top, open on a first visit", !!word() && txt(word()) === "Hide the top", word() && txt(word()));
  word().click(); await H.settle(); await H.settle();
  check("(1) ⭐ one press folds the summary", fold() && fold().hidden);
  check("(1) the word then reads Show the top", txt(word()) === "Show the top");
  check("(1) ⭐ the choice is stored once for every Commons view", t.w.localStorage.getItem("cplCommonsTopFolded") === "1");
  word().click(); await H.settle(); await H.settle();
  check("(1) Show the top brings it all back", fold() && !fold().hidden && t.w.localStorage.getItem("cplCommonsTopFolded") === "0");
  const u = H.boot({ hash: "#program-requirements/list", local: { cplCommonsTopFolded: "1" } });
  await u.boot();
  check("(2) ⭐ a new visit opens with the top folded", u.d.getElementById("prl-fold").hidden && txt(u.d.getElementById("prl-fold-w")) === "Show the top");
  const tabs = { "program_requirements.js": "prl-fold", "coci_lookup.js": "ccl-fold" };
  Object.keys(tabs).forEach((f) => {
    const src = fs.readFileSync(f, "utf8");
    check("(3) " + f + " reads the stored fold as a visit starts and passes its top", /CPL_COMMONS_LIST\.topFolded/.test(src)
      && new RegExp('foldId: "' + tabs[f] + '"').test(src));
  });
  check("(3) the retired CSR module is gone", !fs.existsSync("canonical_subj4.js"));
  check("(3) the retired Common CR Reference module is gone", !fs.existsSync("cr_reference.js"));
  check("(3) the Exhibits tab's List is gone: that tab draws no fold of its own", !/exh-fold|CPL_COMMONS_LIST/.test(fs.readFileSync("exhibits.js", "utf8")));
  check("(3) the fold word is the engine's Hide the top", /Hide the top|Show the top/.test(txt(word())));
  H.report(results);
})().catch((e) => { console.error(e); process.exit(1); });
