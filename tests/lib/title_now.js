// The title a stored credential title names now, for a test that pins a title and reads the real files. It reads the
// table kb/credential_aliases.py writes (kb/credential_title_moves.json) the way map_links.js reads it: a live title
// (a key of kb/credentials.json) is itself; any other takes its first live hop, else
// its last. A ruled rename (S776's exhibit titles turned "EMT Certification" into "Emergency Medical Technician")
// then moves the pin with the data instead of failing main. The table is the one source; this never reads a snapshot.
"use strict";
const fs = require("fs");
const path = require("path");

module.exports = function titleNow(root) {
  root = root || path.join(__dirname, "..", "..");
  const moves = (JSON.parse(fs.readFileSync(path.join(root, "kb/credential_title_moves.json"), "utf8")).moves) || {};
  const live = JSON.parse(fs.readFileSync(path.join(root, "kb/credentials.json"), "utf8"));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  return function now(title) {
    if (has(live, title)) return title;
    const hops = has(moves, title) ? moves[title] : null;
    if (!hops || !hops.length) return title;
    for (const h of hops) if (has(live, h)) return h;
    return hops[hops.length - 1];
  };
};
