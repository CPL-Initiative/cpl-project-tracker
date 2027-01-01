// cpl_api.js: the site's public key and its database address, in one file. The pages read them here, so a new key is one
// line in one file. The supplier retires the older kind of public key in early 2027, and this is the newer kind.
//
// A page loads this file before any script that calls the database. A script asks for a call's headers:
//
//   CPL_API.headers()                                      a visitor's call
//   CPL_API.headers(session.access_token)                  a signed-in person's call
//   CPL_API.headers(token, { Prefer: "return=minimal" })   either one, with more headers
//
// The key travels on apikey. Authorization carries a signed-in person's token and nothing else: this kind of key is not
// a token, so it never goes there, and a visitor's call sends no Authorization.
//
// The key is public by design, and the database's own rules decide what it reads. tests/public_key_one_file.test.js fails
// a page file that carries its own copy.
(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CPL_API = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";
  var KEY = "sb_publishable_LOTp2s8Lh0BuVEYtJekYjg_uK8JExvu";
  function headers(token, extra) {
    var h = { apikey: KEY }, k;
    if (token && token !== KEY) h.Authorization = "Bearer " + token;
    for (k in extra) h[k] = extra[k];
    return h;
  }
  return { url: "https://hvuwhnbuahrtptokpqfh.supabase.co", key: KEY, headers: headers };
});
