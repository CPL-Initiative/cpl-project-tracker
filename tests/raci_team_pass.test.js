// Shared "team phrase" edit gate on the Team & RACI tab (raci.js) — jsdom test.
//
// Guards:
//  (a) raci.js carries the phrase plumbing (TEAM_PASS_KEY, the x-team-pass header,
//      the "Unlock editing" UI) and the schema file documents the server gate;
//  (b) headersFor() attaches x-team-pass ONLY for a team-phrase pseudo-session,
//      and a real magic-link session still sends its Bearer token (no regression);
//  (c) teamSession() reflects localStorage (set ⇒ {teamPass}; unset ⇒ null).
//
// The server side (team_pass_ok reading the request header) is validated live via
// the Supabase MCP — it can't be exercised from this sandbox.
//
// Run from repo root: `npm test` (or `node tests/raci_team_pass.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

// ── Part A — static invariants ──
const SRC = fs.readFileSync("raci.js", "utf8");
check("raci.js defines TEAM_PASS_KEY", /TEAM_PASS_KEY\s*=\s*"cpl_team_pass"/.test(SRC));
check("raci.js sends the x-team-pass header", /x-team-pass/.test(SRC));
check("raci.js has the phrase-unlock UI", /Unlock editing/.test(SRC) && /team phrase/i.test(SRC));
check("raci.js no longer forces an email magic-link to edit", !/Sign in to edit/.test(SRC));
// The update composer offers the team phrase IN PLACE (email-link visitor unlocks
// without leaving the popup) — not a dead "sign in elsewhere" message.
check("update composer offers the team phrase in place", /unlockBox\(/.test(SRC) && !/Sign in \(CCCCO MAP\) to add an update/.test(SRC));
// The phrase is VALIDATED server-side on entry (call the team_pass_ok RPC) so a
// wrong phrase is rejected, never stored.
check("phrase is verified via the team_pass_verify RPC before storing",
  /rpc\/team_pass_verify/.test(SRC) && /p_site: "team"/.test(SRC) && /function verifyPhrase/.test(SRC) && /verifyPhrase\(/.test(SRC));
check("a wrong phrase is surfaced, not silently stored", /doesn't match/.test(SRC));
// A reviewer-only admin can view + change the shared phrase.
// The editor moved to its own tab (team_phrases.js) — Sam, 2026-08-12: "I lost
// track of where Manage team phrases is." raci.js keeps the familiar button and
// navigates; it must NOT carry a second copy of the editor.
check("Manage-team-phrases button survives and points at the tab",
  /Manage team phrases/.test(SRC) && /navigate\("team-phrases"\)/.test(SRC));
check("raci.js no longer writes team_access itself", !/team_access\?id=eq\./.test(SRC));
// The reviewer gate moved with the editor. It is enforced server-side
// (team_access carries only is_allowed_reviewer() policies); team_phrases.js
// must PRESENT it — and must not treat a phrase as sufficient.
const TPX = fs.readFileSync("team_phrases.js", "utf8");
check("the admin is gated to magic-link reviewers (not team-phrase users)",
  /Sign in to view the phrases/.test(TPX) && !/x-team-pass/.test(TPX));

const SQL = fs.readFileSync("raci/supabase_raci.sql", "utf8");
check("schema documents team_access + the server gate", /team_access/.test(SQL) && /team_pass_ok/.test(SQL));
check("schema reads the x-team-pass header server-side", /request\.headers.*x-team-pass|x-team-pass/.test(SQL));
check("schema gives reviewers read+update on team_access (anon still blocked)",
  /ta_select on public\.team_access for select using \(is_allowed_reviewer\(\)\)/.test(SQL) &&
  /ta_update on public\.team_access for update/.test(SQL));

// ── Part B — behavior, loaded into jsdom ──
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>",
  { runScripts: "outside-only", url: "https://cpl-initiative.github.io/cpl-project-tracker/" });
const w = dom.window;
w.CPL_API = require("../cpl_api.js");   // the page loads it first
w.fetch = function () { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve([]); } }); };
w.eval(SRC);
const API = w.CPL_RACI_TAB;
check("module exposes the test hooks", !!API && typeof API._headersFor === "function" && typeof API._teamSession === "function");

// (b) headersFor — the phrase pseudo-session attaches x-team-pass.
const hTeam = API._headersFor({ teamPass: "secret-phrase" });
check("team-phrase session attaches x-team-pass", hTeam["x-team-pass"] === "secret-phrase");
check("team-phrase session still carries the public key on apikey", hTeam.apikey === w.CPL_API.key);
// The 401 bug: a phrase session has no user token, so it sends no Authorization
// at all — an empty "Bearer " 401s at PostgREST's auth layer before
// team_pass_ok() ever runs.
check("team-phrase session sends no Bearer (an empty one is refused)", !("Authorization" in hTeam));
// A page whose shared file did not arrive sends the phrase with no key, and the call is refused; nothing throws.
const bareWin = new JSDOM("", { runScripts: "outside-only", url: "https://cpl-initiative.github.io/cpl-project-tracker/" }).window;
bareWin.fetch = w.fetch; bareWin.eval(SRC);
const hBare = bareWin.CPL_RACI_TAB._headersFor({ teamPass: "secret-phrase" });
check("without the shared file there is no key to send, and no second one", !("apikey" in hBare) && hBare["x-team-pass"] === "secret-phrase");

// a real magic-link session sends its Bearer token and NO x-team-pass (no regression).
const hSess = API._headersFor({ access_token: "jwt.aa.bb" });
check("magic-link session sends its Bearer token", hSess.Authorization === "Bearer jwt.aa.bb");
check("magic-link session does NOT send x-team-pass", !("x-team-pass" in hSess));

// Prefer header still threads through.
check("Prefer header threads through headersFor", API._headersFor({ teamPass: "p" }, "return=minimal").Prefer === "return=minimal");

// (c) teamSession reflects localStorage.
try { w.localStorage.removeItem("cpl_team_pass"); } catch (e) {}
check("no stored phrase ⇒ teamSession() is null", API._teamSession() === null);
w.localStorage.setItem("cpl_team_pass", "open-sesame");
const ts = API._teamSession();
check("stored phrase ⇒ teamSession() unlocks", ts && ts.teamPass === "open-sesame");

// ── report ──
let failed = 0;
results.forEach(function (r) { console.log((r[1] ? "PASS " : "FAIL ") + r[0]); if (!r[1]) failed++; });
console.log("\n" + (results.length - failed) + "/" + results.length + " passed");
process.exit(failed ? 1 : 0);
