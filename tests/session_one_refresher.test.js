// One refresher: with cpl_session.js on the page, only the keeper exchanges a refresh token.
//
// WHY (2026-12-04). A reviewer session was revoked at 8:02 AM PT by GoTrue with
// `refresh 400 refresh_token_already_used`: a refresh token rotated at 7:34 PM PT the evening
// before was exchanged a second time. Besides cpl_session.js, seven modules posted
// grant_type=refresh_token themselves, each from its own copy of the session, so the keeper and a
// module (or two modules) could spend the same token, and a module could spend a per-tab copy a
// sibling browser tab had already rotated. GoTrue reads a second spend as token theft and revokes
// the session.
//
// (a) Behavioral: cpl_session.js + team_phrases.js + project_lifecycle.js in one window. The keeper
//     starts a refresh on load; both modules write while it is in flight; then this tab is handed
//     a stale per-tab copy (the consumed token) while the shared copy holds the rotated one, and a
//     module writes again. Exactly one POST reaches the token endpoint.
// (b) Contract: every JS file that posts grant_type=refresh_token, other than cpl_session.js,
//     routes each exchange through CPL_SESSION.ensureFresh() when the keeper is present.
//
// Run from repo root: `npm test` (or `node tests/session_one_refresher.test.js`).

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
const settle = (ms) => new Promise((r) => setTimeout(r, ms || 20));

const KEEPER = fs.readFileSync("cpl_session.js", "utf8");
const TP = fs.readFileSync("team_phrases.js", "utf8");
const PL = fs.readFileSync("project_lifecycle.js", "utf8");

const JWT0 = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXJlbmNlIiwidiI6MH0.signature-zero";
const JWT1 = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXJlbmNlIiwidiI6MX0.signature-one";
const TOKEN_URL = /\/auth\/v1\/token\?grant_type=refresh_token/;

function boot() {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="tp-root"></div></body></html>',
    { runScripts: "outside-only", url: "https://cpl-initiative.github.io/cpl-project-tracker/" });
  const w = dom.window;
  // An expired session in both stores: the keeper and the modules all judge it due for renewal.
  const stale = { access_token: JWT0, refresh_token: "rt-0", email: "reviewer@example.edu",
    exp: Date.now() - 1000, shared_since: Date.now() - 60000 };
  w.sessionStorage.setItem("cpl_sb", JSON.stringify(stale));
  w.sessionStorage.setItem("cpl_sb_tab", "1");
  w.localStorage.setItem("cpl_sb", JSON.stringify(stale));
  w.alert = function () {};
  w.__posts = [];
  w.__spent = {};
  w.fetch = function (url, init) {
    url = String(url);
    if (TOKEN_URL.test(url)) {
      const rt = JSON.parse((init && init.body) || "{}").refresh_token;
      w.__posts.push(rt);
      // GoTrue: the first spend rotates; a second spend of the same token is a reuse, 400.
      if (w.__spent[rt]) {
        return new Promise((r) => setTimeout(() => r({ ok: false, status: 400,
          json: () => Promise.resolve({ error_code: "refresh_token_already_used" }) }), 5));
      }
      w.__spent[rt] = true;
      return new Promise((r) => setTimeout(() => r({ ok: true, status: 200,
        json: () => Promise.resolve({ access_token: JWT1, refresh_token: "rt-1", expires_in: 3600 }) }), 5));
    }
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([{ id: "raci" }]) });
  };
  return { dom, w, stale };
}

(async () => {
  // ── (a) two modules and the keeper, one POST ────────────────────────────────
  {
    const { dom, w, stale } = boot();
    w.eval(KEEPER);              // auto-starts: its first tick begins the one exchange
    w.eval(TP);
    w.eval(PL);
    check("the keeper and both modules loaded",
      !!(w.CPL_SESSION && w.CPL_TEAM_PHRASES && w.CPL_PROJECT_LIFECYCLE));

    // Both modules write while the keeper's exchange is still in flight.
    const root = w.document.getElementById("tp-root");
    const def = w.CPL_TEAM_PHRASES.PHRASES[0];
    w.CPL_TEAM_PHRASES._state.draft[def.id] = "a new phrase";
    w.CPL_TEAM_PHRASES._save(def.id, root);
    w.CPL_PROJECT_LIFECYCLE.restore("1.1");
    await settle(40);

    check("concurrent writes from two modules beside the keeper: one POST to the token endpoint (saw " + w.__posts.length + ")",
      w.__posts.length === 1);
    check("no refresh token is spent twice", new Set(w.__posts).size === w.__posts.length);
    const after = JSON.parse(w.localStorage.getItem("cpl_sb") || "null");
    check("the session survives, rotated (the shared copy holds the new token)",
      !!after && after.access_token === JWT1 && after.refresh_token === "rt-1");

    // This browser tab now holds a STALE per-tab copy: the consumed rt-0, while the shared copy
    // carries rt-1 (a sibling tab renewed). A write here must adopt the shared copy, never re-spend.
    w.sessionStorage.setItem("cpl_sb", JSON.stringify(stale));
    w.CPL_TEAM_PHRASES._state.draft[def.id] = "another phrase";
    w.CPL_TEAM_PHRASES._save(def.id, root);
    w.CPL_PROJECT_LIFECYCLE.restore("1.2");
    await settle(40);
    check("a stale per-tab copy is not exchanged: still exactly one POST (saw " + w.__posts.length + ")", w.__posts.length === 1);
    check("the consumed token rt-0 is never posted a second time",
      w.__posts.filter((t) => t === "rt-0").length <= 1);
    const tab = JSON.parse(w.sessionStorage.getItem("cpl_sb") || "null");
    check("the tab adopted the rotated session", !!tab && tab.access_token === JWT1);
    w.close();
    dom.window.close();
  }

  // ── (a2) factsheet_edit.js: a stale, undated per-tab copy never reaches the shared store ──
  // The fact sheet dates a token by its JWT and hands an undated session's date to the keeper
  // through CPL_SESSION.adopt. Adopting a STALE per-tab copy would overwrite the rotated shared
  // record with the consumed token and exchange it (COBIx on #4192).
  {
    const FS = fs.readFileSync("fact-sheet/factsheet_edit.js", "utf8");
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
    const jwt = (v, expSec) => "eyJhbGciOiJIUzI1NiJ9." + b64({ sub: "reviewer", email: "reviewer@example.edu", v, exp: expSec }) + ".signature-" + v;
    const past = Math.floor(Date.now() / 1000) - 60;
    const FJ0 = jwt("zero", past), FJ1 = jwt("one", past);
    const FJ2 = jwt("two", Math.floor(Date.now() / 1000) + 3600);
    const STAMP = Date.now() - 5 * 24 * 3600 * 1000;

    function fsBoot(shared) {
      const dom = new JSDOM('<!DOCTYPE html><html><body><main id="fs"></main></body></html>',
        { runScripts: "outside-only", url: "https://cpl-initiative.github.io/cpl-project-tracker/fact-sheet/" });
      const w = dom.window;
      w.localStorage.setItem("cpl_sb", JSON.stringify(shared));
      w.alert = function () {}; w.prompt = function () { return null; };
      w.__posts = []; w.__spent = {};
      w.fetch = function (url, init) {
        url = String(url);
        if (TOKEN_URL.test(url)) {
          const rt = JSON.parse((init && init.body) || "{}").refresh_token;
          w.__posts.push(rt);
          if (w.__spent[rt]) {
            return new Promise((r) => setTimeout(() => r({ ok: false, status: 400,
              json: () => Promise.resolve({ error_code: "refresh_token_already_used" }) }), 5));
          }
          w.__spent[rt] = true;
          return new Promise((r) => setTimeout(() => r({ ok: true, status: 200,
            json: () => Promise.resolve({ access_token: FJ2, refresh_token: "rt-2", expires_in: 3600 }) }), 5));
        }
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
      };
      return { dom, w };
    }

    // The shared copy holds rt-1, expired and dated: the keeper renews it once on load (rt-1 -> rt-2).
    {
      const { dom, w } = fsBoot({ access_token: FJ1, refresh_token: "rt-1", email: "reviewer@example.edu",
        exp: Date.now() - 1000, shared_since: STAMP });
      w.eval(KEEPER);
      await settle(30);
      // This tab then holds a STALE, UNDATED per-tab copy: the consumed rt-0, no `exp`.
      w.sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: FJ0, refresh_token: "rt-0", email: "reviewer@example.edu" }));
      w.eval(FS);
      check("factsheet_edit.js loaded beside the keeper", !!w.CPL_FACTSHEET_EDIT);
      w.CPL_FACTSHEET_EDIT.persistSectionOrder();
      await settle(40);
      check("factsheet, stale undated per-tab copy: exactly one POST (saw " + w.__posts.length + ": " + w.__posts.join(",") + ")",
        w.__posts.length === 1);
      check("factsheet never posts the consumed token rt-0", w.__posts.indexOf("rt-0") === -1);
      const shared = JSON.parse(w.localStorage.getItem("cpl_sb") || "null");
      check("the rotated shared record survives (rt-2)", !!shared && shared.refresh_token === "rt-2");
      w.close(); dom.window.close();
    }

    // The same undated token in both stores: the fact sheet hands the keeper the JWT's date, the keeper
    // renews once, and the 30-day cap keeps its original stamp.
    {
      const undated = { access_token: FJ0, refresh_token: "rt-0", email: "reviewer@example.edu", shared_since: STAMP };
      const { dom, w } = fsBoot(undated);
      w.sessionStorage.setItem("cpl_sb", JSON.stringify(undated));
      w.sessionStorage.setItem("cpl_sb_tab", "1");
      w.eval(KEEPER);
      await settle(30);
      w.eval(FS);
      w.CPL_FACTSHEET_EDIT.persistSectionOrder();
      await settle(40);
      check("factsheet, undated live session: renewed with one POST of rt-0 (saw " + w.__posts.join(",") + ")",
        w.__posts.length === 1 && w.__posts[0] === "rt-0");
      const shared = JSON.parse(w.localStorage.getItem("cpl_sb") || "null");
      check("the renewal keeps shared_since, so the 30-day cap does not restart",
        !!shared && shared.refresh_token === "rt-2" && shared.shared_since === STAMP);
      w.close(); dom.window.close();
    }
  }

  // ── fallback: without the keeper, a module still renews on its own ─────────
  {
    const { dom, w } = boot();
    w.eval(TP);
    const root = w.document.getElementById("tp-root");
    const def = w.CPL_TEAM_PHRASES.PHRASES[0];
    w.CPL_TEAM_PHRASES._state.draft[def.id] = "a new phrase";
    w.CPL_TEAM_PHRASES._save(def.id, root);
    await settle(40);
    check("with no keeper on the page, the module's own exchange still runs (one POST)",
      w.__posts.length === 1);
    const tab = JSON.parse(w.sessionStorage.getItem("cpl_sb") || "null");
    check("and it stores the renewed session", !!tab && tab.access_token === JWT1);
    w.close();
    dom.window.close();
  }

  // ── (b) contract: every other refresher is guarded by the keeper ───────────
  {
    const SKIP = new Set(["node_modules", ".git", "tests", ".claude"]);
    const found = [];
    (function walk(dir) {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (SKIP.has(ent.name)) continue;
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(p);
        else if (/\.js$/.test(ent.name) && fs.readFileSync(p, "utf8").includes("grant_type=refresh_token")) {
          found.push(path.relative(".", p).split(path.sep).join("/"));
        }
      }
    })(".");
    const others = found.filter((f) => f !== "cpl_session.js").sort();
    // Seven until 2026-12-23, when unified_courses.js retired with its tab; six until 2026-12-26, when the old exhibit reference did.
    check("the scan finds cpl_session.js and the five module refreshers (" + found.length + " files)",
      found.includes("cpl_session.js") && others.length >= 5);

    for (const f of others) {
      const src = fs.readFileSync(f, "utf8");
      const keeperFn = /function keeper\(\)\s*\{\s*var K = window\.CPL_SESSION;\s*return K && typeof K\.ensureFresh === ["']function["'] \? K : null;\s*\}/.test(src);
      check(f + " defines keeper() over window.CPL_SESSION.ensureFresh", keeperFn);
      // Each exchange site: a call to the module's own refreshToken(...), or a raw fetch of the token
      // URL outside a refreshToken definition. The 400 characters before it must route to the keeper.
      const sites = [];
      const callRe = /(^|[^\w.])refreshToken\(/g;
      let m;
      while ((m = callRe.exec(src))) {
        const at = m.index + m[1].length;
        if (/function\s+$/.test(src.slice(Math.max(0, at - 12), at))) continue;   // the definition
        sites.push(at);
      }
      const fetchRe = /fetch\([^)]*grant_type=refresh_token/g;
      while ((m = fetchRe.exec(src))) {
        const before = src.slice(Math.max(0, m.index - 200), m.index);
        if (/function\s+refreshToken\s*\(/.test(before)) continue;   // inside the definition, counted at its calls
        sites.push(m.index);
      }
      check(f + " has at least one exchange site", sites.length > 0);
      const unguarded = sites.filter((at) => {
        const before = src.slice(Math.max(0, at - 1600), at);
        return !(/var K = keeper\(\);/.test(before) && /if \(K\)[\s\S]*K\.ensureFresh\(\)/.test(before));
      });
      check(f + ": every exchange is preceded by the keeper route (" + sites.length + " sites)",
        unguarded.length === 0);
    }
  }

  let failed = 0;
  for (const [name, ok] of results) {
    console.log((ok ? "PASS" : "FAIL") + "  " + name);
    if (!ok) failed++;
  }
  console.log(failed === 0 ? `All ${results.length} checks passed.` : `${failed} of ${results.length} checks FAILED.`);
  process.exit(failed === 0 ? 0 : 1);
})();
