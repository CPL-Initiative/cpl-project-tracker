#!/usr/bin/env python3
"""scripts/library_publish.py's pure half: which records are due, and the update and receipt it makes.

    python3 tests/library_publish_test.py

A draft from the card is published only once a person approved it (Replace the public copy) or
asked for it at once; the new version becomes Current, the one before it Replaced, a Draft entry
for the same version is replaced, Changes to make and regen are cleared, and the receipt keeps the
before-values the guarded update is checked against (Rule 10 a2).
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts"))
import library_publish as lp  # noqa: E402

fails = []


def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg)
    if not ok:
        fails.append(msg)


R = {"id": "r1", "slug": "ell-iet-cpl-starting-points", "version": "2", "updated_at": "2026-11-05T01:00:00+00:00",
     "refresh_note": "December 9", "url": "https://claude.ai/artifact/x",
     "versions": [{"label": "Version 1", "status": "Replaced by v2"}, {"label": "Version 2", "status": "Current"},
                  {"label": "Version 3", "status": "Draft: an earlier session's draft"}],
     "regen": {"requested_at": "t0", "requested_by": "Sam", "publish": "show", "ready_at": "t1", "draft_id": "d1",
               "approved_at": "t2", "approved_by": "Sam"}}
D = {"id": "d1", "summary": "Changed the agenda date.", "made_by": "Ashley"}

check(lp.due(R), "an approved draft from the card is due")
check(not lp.due({**R, "regen": {**R["regen"], "approved_at": None}}), "a draft no one approved is not")
check(lp.due({**R, "regen": {**R["regen"], "approved_at": None, "publish": "replace"}}), "a request to replace at once is due")
check(not lp.due({**R, "regen": {**R["regen"], "draft_id": None}}), "a session's draft (no draft_id) is the session's to publish")
check(not lp.due({**R, "regen": None}), "a record with no request is not")

u = lp.record_update(R, D, "2026-11-05")
cur = [v for v in u["versions"] if str(v.get("status", "")).startswith("Current")]
check(u.get("version") == "3", "the record moves to Version 3")
check(len(cur) == 1 and cur[0]["label"] == "Version 3" and "Changed the agenda date." in cur[0]["status"], "Version 3 is Current, with what changed")
check("Ashley" in cur[0]["status"] and "Sam" in cur[0]["status"], "it names who drafted it and who approved it")
check(any(v["label"] == "Version 2" and v["status"] == "Replaced by v3" for v in u["versions"]), "Version 2 reads Replaced by v3")
check(not any(str(v.get("status", "")).startswith("Draft") for v in u["versions"]), "the older Draft entry for Version 3 is replaced, not kept beside it")
check(u["refresh_note"] is None and u["regen"] is None, "Changes to make and the request are cleared")
check(u["url"] == lp.PAGES + "ell-iet-cpl-starting-points/", "the record links its Pages copy")
check(R["versions"][1]["status"] == "Current", "the record read is not changed in place")

rc = lp.receipt(R, D, u, "2026-11-05")
check(rc["before"]["updated_at"] == R["updated_at"], "the receipt keeps the updated_at the update is guarded on")
check(set(u) <= set(rc["before"]), "the receipt keeps a before-value for every field the update writes")
check(rc["page"] == "library/ell-iet-cpl-starting-points/index.html", "the receipt names the page it wrote")

# Fix 3 (Sam, 2026-11-05: "build fixes 1-3"): a card draft the model made, for a piece a script rebuilds.
SR = {**R, "rebuild_from": "CPLBrain/04-projects/x/make_tabs.py a.html -o b.html"}
u2 = lp.record_update(SR, {**D, "model": "claude-opus-5-5"}, "2026-11-05")
check([v for v in u2["versions"] if str(v.get("status", "")).startswith("Current")][0].get("source_behind") is True,
      "a model's draft of a scripted piece marks its version source_behind")
u3 = lp.record_update(SR, {**D, "model": None}, "2026-11-05")
check(not any(v.get("source_behind") for v in u3["versions"]), "a session's draft, built from the source, does not")
u4 = lp.record_update({**R, "rebuild_from": "Edit the page on its card."}, {**D, "model": "claude-opus-5-5"}, "2026-11-05")
check(not any(v.get("source_behind") for v in u4["versions"]), "nor does a piece with no script behind it")
u5 = lp.record_update({**R, "rebuild_from": "The page itself; python3 scripts/library_page.py x <the built HTML>"}, {**D, "model": "m"}, "2026-11-05")
check(not any(v.get("source_behind") for v in u5["versions"]), "nor one whose only script copies the page to Pages")
check("rebuild_from" in open(lp.__file__).read().split("def write_phase")[1].split("\n")[1] and "made_by,model" in open(lp.__file__).read(),
      "the run reads rebuild_from and the draft's model")

# A new piece drafted on its card from the starter (Sam, 2026-11-10): Version 1, filed on the web, Requested to Draft.
N = {"id": "n1", "slug": "adding-cpl-coordinator-noncredit-lead-to-map-mwauxci5", "version": None, "status": "requested",
     "made_on": None, "home": "not_filed", "url": None, "versions": [], "updated_at": "2026-11-10T18:00:00+00:00",
     "regen": {"requested_at": "t0", "requested_by": "Sam", "new_piece": True, "ready_at": "t1", "draft_id": "d9",
               "approved_at": "t2", "approved_by": "Sam"}}
un = lp.record_update(N, {"id": "d9", "summary": "Steps to add the two contacts.", "made_by": "Sam", "model": "m"}, "2026-11-10")
check(lp.due(N) and lp.is_new_piece(N), "an approved new piece is due, and known as new")
check(un["version"] == "1" and un["versions"][-1]["label"] == "Version 1", "a new piece publishes as Version 1")
check(un["home"] == "web" and un["url"].endswith("/library/" + N["slug"] + "/") and un["file_type"] == "html",
      "it is filed on the web at its Pages address (home and url move together, as cpl_library_filed_ck asks)")
check(un["status"] == "draft" and un["made_on"] == "2026-11-10", "a Requested piece moves to Draft and takes the day as made on")
check("first public copy" in un["versions"][-1]["status"], "its version says it is the first public copy")
check(not lp.is_new_piece(R) and "home" not in lp.record_update(R, D, "2026-11-05"), "a revision moves none of that")
check("mkdir(parents=True" in open(lp.__file__).read(), "--write makes the new piece's folder")

# Pictures (Sam, 2026-11-11): the one figure a page may carry, and the files written beside it.
import base64  # noqa: E402
WEBP = base64.b64encode(b"RIFF\x10\x00\x00\x00WEBPVP8 " + b"x" * 80).decode()
PNG = base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"x" * 80).decode()
FIG = ('<figure class="shot"><a href="img/%d.%s" target="_blank" rel="noopener"><img src="img/%d.%s" alt="MAP Main Menu" '
       'width="10" height="10" loading="lazy"></a></figure>')
MAIN = '<main id="main"><h1>T</h1><p>One.</p>%s</main>'
page = MAIN % (FIG % (1, "webp", 1, "webp") + FIG % (2, "png", 2, "png") + FIG % (3, "webp", 3, "webp") + FIG % (4, "webp", 4, "webp"))
pics = [{"n": 1, "mime": "image/webp", "data": WEBP, "width": 800, "height": 600, "left_out": False},
        {"n": 2, "mime": "image/png", "data": PNG, "width": 5, "height": 5, "left_out": True},
        {"n": 3, "mime": "image/webp", "data": PNG, "width": 5, "height": 5, "left_out": False}]
out, files = lp.place_pictures(page, pics)
check(sorted(files) == ["img/1.webp"] and files["img/1.webp"][:4] == b"RIFF", "a placed picture is a file beside the page")
check('src="img/1.webp" alt="MAP Main Menu" width="800" height="600"' in out, "its figure takes the row's size")
check("img/2." not in out, "a picture left out is dropped from the page")
check("img/3." not in out, "a picture that is not the type it says is dropped")
check("img/4." not in out, "a figure with no picture behind it is dropped")
check(lp.main_problems(lp.strip_figures(out)) == [], "the allowlist passes the page with its figures taken out")
check(any("img" in b for b in lp.main_problems(out)), "and still refuses a figure it was not told to take out")
evil = MAIN % '<figure class="shot"><a href="img/1.webp" target="_blank" rel="noopener"><img src="https://x.example/a.png" alt="" width="1" height="1" loading="lazy"></a></figure>'
check(lp.strip_figures(evil) == evil and lp.main_problems(lp.strip_figures(evil)) != [], "a figure pointing anywhere else is not the fixed form, so it is refused")
handler = MAIN % (FIG % (1, "webp", 1, "webp")).replace(' loading="lazy"', ' onerror="x()" loading="lazy"')
check(lp.strip_figures(handler) == handler, "nor is one with a handler added")
# The contents list of a long piece (Sam, 2026-12-14): contents.mjs's fixed form is taken out before the allowlist,
# as a figure is. Module 4.1's approved draft was refused for "the tag <nav>" from 2026-12-14 to 2026-12-19.
NAV = ('<nav class="cpl-contents" aria-labelledby="cpl-contents-h"><h2 id="cpl-contents-h">Contents</h2>'
       '<ul class="cpl-contents-list"><li><a href="#h-welcome">Welcome</a></li>'
       '<li><a href="#h-take-a-quiz">Take a Quiz &amp; more</a></li></ul></nav>')
long_piece = MAIN % (NAV + '\n<section aria-labelledby="h-welcome"><h2 id="h-welcome">Welcome</h2><p>a</p></section>')
check(any("nav" in b for b in lp.main_problems(long_piece)), "the allowlist alone refuses a <nav>")
check(lp.main_problems(lp.strip_contents(long_piece)) == [], "and passes a long piece with COBI's contents list taken out")
check("cpl-contents" not in lp.strip_contents(long_piece) and "h-welcome" in lp.strip_contents(long_piece), "only the list is taken out")
for label, bent in (("a link that leaves the page", NAV.replace('href="#h-welcome"', 'href="https://x.example/"')),
                    ("a handler on a link", NAV.replace('<a href="#h-welcome">', '<a href="#h-welcome" onclick="x()">')),
                    ("a tag inside a link", NAV.replace(">Welcome<", "><img src=x>Welcome<")),
                    ("a style attribute", NAV.replace('<ul class="cpl-contents-list">', '<ul class="cpl-contents-list" style="x">')),
                    ("another class", NAV.replace('class="cpl-contents"', 'class="cpl-contents x"')),
                    ("a script after the list", NAV.replace("</ul></nav>", "</ul><script>x()</script></nav>")),
                    ("an empty list", NAV.replace('<li><a href="#h-welcome">Welcome</a></li><li><a href="#h-take-a-quiz">Take a Quiz &amp; more</a></li>', ""))):
    page = MAIN % (bent + "<p>a</p>")
    check(lp.strip_contents(page) == page and lp.main_problems(lp.strip_contents(page)) != [], "a contents list with %s is not the fixed form, so it is refused" % label)
check(any("nav" in b for b in lp.main_problems(lp.strip_contents(MAIN % '<nav aria-label="x"><a href="https://x.example/">x</a></nav>'))), "any other <nav> is still refused")
check("main_problems(strip_contents(strip_figures(" in open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "library_publish.py")).read(),
      "--write takes the contents list out before the allowlist")
check(lp.added_risks(lp.strip_figures("<p>a</p>"), lp.strip_figures("<p>a</p>" + FIG % (1, "webp", 1, "webp"))) == [],
      "a revision that adds a picture is no new source")
check(lp.added_risks("<p>a</p>", '<p>a</p><img src="https://x.example/a.png">') != [], "one that adds any other image still is")
wf = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".github", "workflows", "library-publish.yml")).read()
check("git add -A library/*/img/" in wf, "the publish run commits the picture files, and their removal")
# COBIx on #3095: a picture left out after publishing must leave the site, and the tick box must reach the record.
import pathlib  # noqa: E402
import tempfile  # noqa: E402
with tempfile.TemporaryDirectory() as td:
    folder = pathlib.Path(td)
    (folder / "img").mkdir()
    for nm in ("1.webp", "3.webp", "notes.txt"):
        (folder / "img" / nm).write_bytes(b"x")
    gone = [p.name for p in lp.stale_pictures(folder, {"img/1.webp": b"x"})]
    check(gone == ["3.webp"], "a picture the page no longer shows is deleted from its folder; nothing else is touched")
    check(lp.stale_pictures(folder / "none", {}) == [], "a page with no picture folder has nothing to delete")
check(lp.unstamp('<script src="../../sierra/sidebar.js?v=ec58e874" defer></script><link href="a.css?v=0123abcd">')
      == '<script src="../../sierra/sidebar.js" defer></script><link href="a.css">', "a draft read off Pages loses its version stamps before it is written")
check(lp.unstamp('<a href="https://x.example/p?v=12345678">x</a>') == '<a href="https://x.example/p?v=12345678">x</a>', "and nothing else changes")
src = open(lp.__file__).read()
check('d["html"] = unstamp(' in src, "--write takes the stamps off")
check("for old in stale_pictures(page.parent, files):" in src and "old.unlink()" in src, "--write deletes them")
check(not lp.pictures_checked(N) and lp.pictures_checked({"regen": {"pictures_checked_by": "Sam", "pictures_checked_at": "t"}})
      and not lp.pictures_checked({"regen": {"pictures_checked_by": " ", "pictures_checked_at": "t"}}),
      "an approval says who checked the pictures, or it does not count")
check("if files and not pictures_checked(r):" in src, "--write skips a draft with pictures nobody is recorded as checking")

# #4456: a suffixed slug names no folder; the record's url names the one its page lives in, and the publish run
# replaces that page (the same cases as tests/library_make_draft.test.js runs on library.js and page_url.mjs).
ELL = {**R, "slug": "ell-healthcare-pathways-cpl-starting-points-mw9tepdk",
       "url": lp.PAGES + "ell-healthcare-pathways-cpl-starting-points/"}
check(lp.folder(ELL) == "ell-healthcare-pathways-cpl-starting-points", "a suffixed slug publishes to the folder its url names")
check(lp.folder({**ELL, "url": "/library/ell-healthcare-pathways-cpl-starting-points/"}) == "ell-healthcare-pathways-cpl-starting-points"
      and lp.folder({**ELL, "url": "library/ell-healthcare-pathways-cpl-starting-points/index.html"}) == "ell-healthcare-pathways-cpl-starting-points",
      "a relative /library/<folder>/ or library/<folder>/... url names the folder too")
check(lp.folder({**ELL, "url": "https://claude.ai/artifact/x"}) == ELL["slug"] and lp.folder({**ELL, "url": None}) == ELL["slug"],
      "a url that is not a Library Pages address falls back to the slug")
check(lp.folder({**ELL, "url": lp.PAGES + "Bad_Folder/"}) == ELL["slug"], "a url whose folder is not a slug's shape falls back to the slug")
ue = lp.record_update(ELL, D, "2026-12-10")
check(ue["url"] == ELL["url"] and ue["versions"][-1]["url"] == ELL["url"]
      and lp.receipt(ELL, D, ue, "2026-12-10")["page"] == "library/ell-healthcare-pathways-cpl-starting-points/index.html",
      "the update keeps the url's folder, and the receipt names that page")
check('page = ROOT / "library" / fo / "index.html"' in src, "--write replaces the page in the url's folder")

# Delete removes the page (Sam, 2026-12-13): only a piece deleted since DELETE_SINCE, only its own Pages folder, and
# never a folder a record still on the list points at.
P = lp.PAGES
deleted = [
    {"slug": "gone-flyer", "url": P + "gone-flyer/", "retired_at": "2026-12-14T03:00:00Z"},
    {"slug": "old-dup", "url": P + "old-page/", "retired_at": "2026-11-01T00:00:00Z"},
    {"slug": "shared-dup", "url": P + "kept-page/", "retired_at": "2026-12-15T00:00:00Z"},
    {"slug": "claude-only", "url": "https://claude.ai/artifact/x", "retired_at": "2026-12-15T00:00:00Z"},
    {"slug": "rel-url", "url": "library/rel-page/index.html", "retired_at": "2026-12-15T00:00:00+00:00"},
]
live = [{"slug": "kept", "url": P + "kept-page/"}, {"slug": "no-url", "url": None}]
got = lp.removable(deleted, live)
check(got == [("gone-flyer", "gone-flyer"), ("rel-url", "rel-page")], "removable: deleted since the start, own Pages folder only " + repr(got))
check(("old-dup", "old-page") not in got, "a record retired before Delete began keeps its page")
check(all(f != "kept-page" for _, f in got), "a folder a live record points at is never removed")
check(lp.pages_folder({"url": "https://claude.ai/artifact/x"}) is None, "a claude.ai address names no folder")
check("REMOVED / f" in src and "removed_folders" in src, "--write writes a receipt per removed page and names its folder")

# COBIx's follow-ups on #4741: a failed removal read lands in skipped, and the live read asks only for Library urls.
check("removed = remove_phase(today)" in src and "except Exception" in src.split("removed = remove_phase(today)")[1][:400]
      and 'skipped.append(f"remove phase:' in src, "write_phase keeps a remove_phase error in skipped")
check("retired_at=is.null&url=like.*library*" in src, "the live-record read asks only for rows whose url names the Library")
_api, _today = lp.api, None
try:
    def _boom(*a, **k):
        raise OSError("read failed")
    lp.api = _boom
    raised = False
    try:
        lp.remove_phase("2026-12-14")
    except OSError:
        raised = True
    check(raised, "remove_phase itself still raises, so write_phase is what catches it")
    import io, contextlib, json
    calls = []
    def _rows_then_boom(path, *a, **k):
        calls.append(path)
        if len(calls) == 1:
            return []
        raise OSError("read failed")
    lp.api = _rows_then_boom
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        rc = lp.write_phase("2026-12-14")
    got = json.loads(out.getvalue().strip().splitlines()[-1])
    check(rc == 0 and got["removed"] == [] and any("remove phase: OSError" in x for x in got["skipped"]),
          "a removal read error is reported in skipped and the run still finishes " + repr(got))
finally:
    lp.api = _api

# ── The team-only lock (Sam, 2026-12-13; docs/reference/lanes/library.md) ──────────────────────────────────────────
# "Can it go in the Public Library?" No: the run writes no Pages copy (a Pages address is open to anyone who has it),
# and names, counts and explains the skip. A missing answer reads Yes, as existing pieces do.
check(lp.team_only({"public_allowed": False}), "a piece whose answer is No is team-only")
check(not lp.team_only({"public_allowed": True}) and not lp.team_only({}) and not lp.team_only(None),
      "Yes, or no answer yet, is not team-only")
why = lp.team_only_reason({"slug": "team-memo", "public_allowed": False, "public_allowed_by": "Ashley",
                           "public_allowed_at": "2026-12-14T10:00:00+00:00"})
check(why.startswith("team-memo: team-only") and "reads No" in why and "Ashley" in why and "no Pages copy" in why,
      "the skip names the piece, the answer, who set it and what the run did not do: " + why)
_api = lp.api
try:
    import io, contextlib, json, urllib.error
    LOCKED = {**R, "slug": "team-memo", "url": lp.PAGES + "team-memo/", "public_allowed": False,
              "public_allowed_by": "Ashley", "public_allowed_at": "2026-12-14T10:00:00+00:00"}
    seen = []

    def _locked(path, *a, **k):
        seen.append(path)
        if path.startswith("cpl_library?select=") and "regen=not.is.null" in path:
            return [LOCKED]
        if path.startswith("cpl_library_drafts"):
            raise AssertionError("a team-only piece's draft was read for publishing")
        return []
    lp.api = _locked
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        rc = lp.write_phase("2026-12-14")
    got = json.loads(out.getvalue().strip().splitlines()[-1])
    check(rc == 0 and got["published"] == [] and got["team_only"] == ["team-memo"] and got["skipped_count"] == 1
          and any(x.startswith("team-memo: team-only") for x in got["skipped"]),
          "--write skips a team-only piece, names it and counts it: " + repr(got))
    check("public_allowed" in seen[0], "--write reads the lock with the records")

    def _no_column(path, *a, **k):
        if "public_allowed" in path:
            raise urllib.error.HTTPError(path, 400, "column cpl_library.public_allowed does not exist", None, None)
        return []
    lp.api = _no_column
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        rc = lp.write_phase("2026-12-14")
    got = json.loads(out.getvalue().strip().splitlines()[-1])
    check(rc == 0 and any("no public_allowed column yet" in x for x in got["skipped"]),
          "before the migration applies, the run reads without the lock and says so: " + repr(got))
finally:
    lp.api = _api

# ── The quiz and the Ask Sierra chip (Sam, 2026-12-13, Session 806) ──────────────────────────────────────────────
# A draft may end with a Take a Quiz section (fieldsets of radio choices, answers in details); the publisher's own
# allowlist must take it, and still refuse any other input or a form. A draft carries no Ask Sierra chip (COBI shows
# its own beside a draft); the published page gets exactly one, however many the page held.
import library_page as lpg  # noqa: E402
QUIZ = ('<main id="main"><div class="hero"><h1>T</h1></div><div class="body"><section aria-labelledby="h-take-a-quiz">'
        '<h2 id="h-take-a-quiz">Take a Quiz</h2><fieldset class="card"><legend>1. Who decides?</legend>'
        '<label><input type="radio" name="q1" value="a"> Faculty</label><label><input type="radio" name="q1" value="b"> A dean</label>'
        '<details><summary>Show the answer</summary><p>Faculty, in the discipline.</p></details></fieldset></section></div></main>')
check(lp.main_problems(QUIZ) == [], "the quiz's markup passes the publisher's allowlist " + repr(lp.main_problems(QUIZ)))
check(lp.main_problems(QUIZ.replace('type="radio"', 'type="text"')) != [], "an input that is not a radio button is refused")
check(lp.main_problems(QUIZ.replace('<input type="radio" name="q1" value="a">', '<input name="q1" value="a">')) != [],
      "an input with no type is refused")
check(lp.main_problems(QUIZ.replace('value="a"', 'value="a" onclick="x()"')) != [], "a handler on an input is refused")
check(lp.main_problems(QUIZ.replace("<fieldset", "<form><fieldset").replace("</fieldset>", "</fieldset></form>")) != [],
      "a form is refused")
PAGE = "<!doctype html>\n<html><head><title>T</title></head><body>\n<main id=\"main\"><h1>T</h1></main>\n</body></html>\n"
one = lpg.with_sierra(PAGE)
twice = lpg.with_sierra(lpg.with_sierra(one) + "")
for name, page in (("a draft with no chip", one), ("a page published twice", twice),
                   ("a page that already held two", lpg.with_sierra(one.replace("</body>", lpg.SIERRA + "\n</body>")))):
    check(page.count("sierra/sidebar.js") == 1 and page.count("--sierra-bar-bg") == 1,
          "with_sierra: " + name + " ends with exactly one chip and one look")
check(one.index("--sierra-bar-bg") < one.index("</head>") and one.index("</main>") < one.index("sidebar.js") < one.index("</body>"), "the look sits in <head> and the chip after the page's content")
check(lpg.without_sierra(one).count("sidebar.js") == 0 and "--sierra-bar" not in lpg.without_sierra(one), "without_sierra takes the chip and its look away")
built = lpg.build("x-y", "<title>T</title>\n<main id=\"main\"><h1>T</h1></main>\n" + lpg.SIERRA_LOOK + "\n" + lpg.SIERRA)
check(built.count("sierra/sidebar.js") == 1 and built.count("--sierra-bar-bg") == 1,
      "build(): a source that already carries the chip and look comes out with one of each")
psrc = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "library_publish.py")).read()
check("lp.with_sierra(d[\"html\"])" in psrc, "--write puts the one chip on every page it publishes")

if fails:
    print("\n%d check(s) failed" % len(fails))
    sys.exit(1)
print("\nall checks passed")
