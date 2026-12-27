#!/usr/bin/env python3
"""Build a standalone preview of the Common CRs list for a Claude artifact.

Wave 2 PR 9 folded the Common CR Reference into #commons/lists/crs. The page runs
commons_canonical_lists.js against kb/cr_reference_worklist.json, with First Light's
tokens copied from index.html. Saves stay in the page: a shim answers the list's
cr_reference_decisions and kb_curation calls in memory and says so in a banner.

    python3 scripts/build_cr_list_preview.py OUT.html

The output belongs outside the repo (the session scratchpad); the artifact holds it.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def token_css():
    """index.html's :root token blocks: light, the prefers-color-scheme dark block, and data-theme dark."""
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    start = html.index("        :root {")
    end = html.index("        body {", start)
    return html[start:end]


def script_safe(text):
    return text.replace("</script", "<\\/script")


SHIM = r"""
(function () {
  var WORKLIST = JSON.parse(document.getElementById("cr-data").textContent);
  var saved = [];
  function ok(body, status) {
    return Promise.resolve({ ok: true, status: status || 200, headers: { get: function () { return null; } },
      json: function () { return Promise.resolve(JSON.parse(JSON.stringify(body))); },
      text: function () { return Promise.resolve(JSON.stringify(body)); } });
  }
  window.fetch = function (url, init) {
    url = String(url); init = init || {};
    if (/cr_reference_worklist\.json/.test(url)) return ok(WORKLIST);
    if (/\/rest\/v1\/(cr_reference_decisions|kb_curation)/.test(url)) {
      if ((init.method || "GET") === "GET") return ok([]);
      var rows = [];
      try { rows = JSON.parse(init.body); } catch (e) {}
      saved.push(rows);
      var n = document.getElementById("pv-saved");
      if (n) n.textContent = saved.length + " save" + (saved.length === 1 ? "" : "s") + " kept in this page";
      return ok(rows, 201);
    }
    return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve({}); },
      text: function () { return Promise.resolve("{}"); } });
  };
  try { localStorage.setItem("cpl_team_pass", "preview"); } catch (e) {}
  window.CPL_SESSION = { get: function () { return null; }, isFresh: function () { return false; },
    ensureFresh: function () { return Promise.resolve(null); },
    authHeaders: function (extra) { var h = { apikey: "preview", Authorization: "Bearer preview" }; extra = extra || {}; for (var k in extra) h[k] = extra[k]; return h; } };
})();
"""

PAGE = """<meta charset="utf-8">
<title>Common CRs</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700&display=swap">
<style>
{tokens}
  body {{ font-family: 'Source Sans 3', Arial, sans-serif; background-color: var(--bg-off-white); color: var(--text-gray);
    line-height: 1.6; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px));
    padding-block: 12px 32px; }}
  .pv-banner {{ display: flex; flex-wrap: wrap; gap: 4px 16px; align-items: baseline; border: 1px solid var(--border);
    border-radius: 6px; padding: 6px 10px; margin: 0 0 10px; font-size: .8125rem; color: var(--text-body); background: var(--surface-opaque); }}
  .pv-banner strong {{ color: var(--text-strong); }}
  #root {{ min-width: 0; }}
  :focus-visible {{ outline: 2px solid var(--cobalt, currentColor); outline-offset: 2px; }}
  @media (prefers-reduced-motion: reduce) {{ * {{ transition: none !important; animation: none !important; }} }}
</style>
<p class="pv-banner" role="note"><strong>Preview of the Common CRs list.</strong>
<span>The groups as of the daily build. Edits work here, but saves stay in this page and reach nothing; reload to start over.</span>
<span id="pv-saved"></span></p>
<div id="root"></div>
<script type="application/json" id="cr-data">{worklist}</script>
<script>{shim}</script>
<script>{save}</script>
<script>{lists}</script>
<script>window.CPL_CANONICAL_LISTS && window.CPL_CANONICAL_LISTS.boot(document.getElementById("root"), "crs");</script>
"""


def main(out):
    worklist = json.loads((ROOT / "kb" / "cr_reference_worklist.json").read_text(encoding="utf-8"))
    page = PAGE.format(
        tokens=token_css(),
        worklist=script_safe(json.dumps(worklist, ensure_ascii=False, separators=(",", ":"))),
        shim=SHIM,
        save=script_safe((ROOT / "commons_save.js").read_text(encoding="utf-8")),
        lists=script_safe((ROOT / "commons_canonical_lists.js").read_text(encoding="utf-8")),
    )
    pathlib.Path(out).write_text(page, encoding="utf-8")
    print("wrote %s (%.1f MB)" % (out, len(page.encode("utf-8")) / 1e6))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
