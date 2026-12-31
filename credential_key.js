// The key of a credential in the issuers' skills file (library/adopt/credential_skills.json): its issuer and its name,
// each in lower case, "&" read as "and", the marks dropped, every other run of characters outside a-z 0-9 + # read as
// one space. Every page and script that reads the file asks here. kb/credential_key.py is the builders' twin, and
// tests/credential_key.test.js holds the two to one answer on every name we hold.
(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CPL_CREDENTIAL_KEY = api;
})(typeof window !== "undefined" ? window : null, function () {
  function fold(x) {
    return String(x == null ? "" : x).toLowerCase().replace(/&/g, "and").replace(/[\u00ae\u2122\u00a9]/g, "")
      .replace(/[^a-z0-9+#]+/g, " ").trim();
  }
  return { fold: fold, key: function (issuer, name) { return fold(issuer) + "|" + fold(name); } };
});
