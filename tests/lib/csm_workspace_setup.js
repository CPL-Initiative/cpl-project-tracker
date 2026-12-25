// tests/lib/csm_workspace_setup.js
//
// The page every CSM Workspace test opens: the funding tab's own state, a college whose confirmation waits, and the
// workspace booted over it. Shared by csm_workspace.test.js, csm_workspace_record.test.js and csm_workspace_email.test.js,
// which were one file until 2026-12-25 (422 seconds on CI, longer than any other shard could be balanced against).
const fs = require("fs");
const path = require("path");
const H = require("./cpl_funding_harness.js");
const { check, freshDom, boot, finish } = H;

const ROOT = path.join(__dirname, "..", "..");
const SRC = fs.readFileSync(path.join(ROOT, "csm_workspace.js"), "utf8");
const IDX = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const CPL = fs.readFileSync(path.join(ROOT, "CPL_Dashboard.html"), "utf8");
const FUND = fs.readFileSync(path.join(ROOT, "cpl_funding.js"), "utf8");

const COLLEGE = "Mt San Antonio";
const OTHER = "Pasadena";
function session() {
  return {
    get: function () { return { access_token: "header.payload.sig", email: "co@cccco.edu" }; },
    isFresh: function () { return true; },
    authHeaders: function () { return { apikey: "anon", Authorization: "Bearer header.payload.sig" }; }
  };
}
function setup(opts) {
  opts = opts || {};
  const { window } = freshDom();
  if (opts.hash) window.location.hash = opts.hash;
  // The real keeper (cpl_session.js) when a test reads the view's address; a signed-in mock rides on top of it.
  if (opts.keeper) window.eval(fs.readFileSync(path.join(ROOT, "cpl_session.js"), "utf8"));
  if (opts.signedIn) window.CPL_SESSION = Object.assign(window.CPL_SESSION || {}, session());
  const doc = boot(window);
  const T = window.CPL_FUNDING_TAB;
  T._setElig(Object.assign({ coordOk: true, coord: { [COLLEGE]: true, [OTHER]: true },
    optinRow: { [COLLEGE]: { college: COLLEGE, status: "self_attested", requested_at: "2026-11-02T04:00:00Z" },
                [OTHER]: { college: OTHER, status: "confirmed", requested_at: "2026-10-30T04:00:00Z" } },
    optinReview: [{ college: COLLEGE, name: "Dana Lee", title: "Other", email: "dana@mtsac.edu", status: "self_attested",
      requested_at: "2026-11-02T04:00:00Z" }] }, opts.elig || {}));
  T.render();
  // the workspace's pane, as both HTMLs carry it
  const pane = doc.createElement("div");
  pane.id = "tab-csm-workspace";
  pane.innerHTML = '<div id="csm-workspace-root"></div>';
  doc.body.appendChild(pane);
  // The page loads the college short names globally (both HTMLs); the contacts match a MAP name through them.
  window.eval(fs.readFileSync(path.join(ROOT, "college_short_names.js"), "utf8"));
  window.eval(SRC);
  window.CPL_CSM_WORKSPACE.boot();
  // Every stage lists stage 1 first, so the first pick is a college with nothing on file. Most checks below are about
  // the college whose confirmation waits, so the record opens on it unless a check asks for the page's own first pick.
  if (!opts.firstPick && window.CPL_CSM_WORKSPACE._state.sel) { window.CPL_CSM_WORKSPACE._state.sel = COLLEGE; window.CPL_CSM_WORKSPACE.paint(); }
  return { window, doc, T, W: window.CPL_CSM_WORKSPACE, root: doc.getElementById("csm-workspace-root") };
}
const flat = (el) => (el ? el.textContent : "").replace(/\s+/g, " ").trim();
const clickEl = (window, el) => el && el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

const tick = () => new Promise((r) => setTimeout(r, 0));

module.exports = { fs, path, H, check, freshDom, boot, finish, ROOT, SRC, IDX, CPL, FUND, COLLEGE, OTHER, session, setup, flat, clickEl, tick };
