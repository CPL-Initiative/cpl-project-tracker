#!/usr/bin/env python3
"""A hunt row already on main is not rewritten (S821; Sam, 2026-12-16; COBIx's post-merge reviews on #4593, #4645,
#4704, #4707, #4709 and #4714).

WHAT THIS GUARDS:
  (1) THIS TREE AGAINST MAIN: kb/reference/area_hunt_seeds.json here, compared with main's copy, changes no existing
      row's `leaves_when`, `frees` or `owner` unless `_row_edits` gained an entry for that row and field with a reason
      and the value before (kb/hunt_rows.py `violations`). Recheck dates, notes and every other field change freely;
      new rows and rows that left are fine.
  (2) the rule itself, on small copies: each guarded field, the entry that excuses a change and the ones that do not
      (no reason, the wrong field, the wrong value before, an entry main already had), and the fold and replace records;
  (3) the writer (kb/hunt_rows.py) on a temporary copy: `add` refuses an id that is already a row, `add --replaces`
      leaves the old row as it was, `fold` keeps what the row was waiting for, `correct` writes the entry (1) asks for,
      `close` takes a finished row off with its record, `recheck` needs none, and what each writes passes (1) and tests/area_hunt_seeds_totals_test.py's counts;
  (4) where git has the commit: the merge COBIx named on #4707 (d3d8ea23, the merritt-columbia rotation row replaced
      in place) fails this check against its parent.

Run from repo root: python3 tests/hunt_rows_no_rewrite_test.py [--base REF] [--require-base]
CI's full set passes the pull request's base and --require-base; the short run passes nothing, so there the test finds
the base itself (kb/hunt_rows.py `pull_request_base`) and requires it. A pull request is always compared. Anywhere else,
with no base, it uses the merge base with origin/main, and says so when git cannot show one.
"""
import contextlib
import copy
import io
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import hunt_rows as h  # noqa: E402

FAILS = []
N = [0]


def check(name, ok, got=None):
    N[0] += 1
    if not ok:
        print("FAIL " + name + ("" if got is None else "  got: %s" % (str(got)[:600],)))
        FAILS.append(name)


args = sys.argv[1:]
base_ref = args[args.index("--base") + 1] if "--base" in args else None
require = "--require-base" in args
if base_ref is None:
    base_ref = h.pull_request_base()
    require = require or os.environ.get("GITHUB_EVENT_NAME") == "pull_request"

# ── (1) this tree against main ──────────────────────────────────────────────────────────────────────────────────
text = h.base_text(base_ref)
if text is None:
    print("NOTE git cannot show main's copy (%s); this tree was not compared" % (base_ref or "no merge base with origin/main"))
    check("--require-base: main's copy is readable", not require)
else:
    v = h.violations(json.loads(text), h.load())
    for line in v:
        print("  " + line)
    check("no existing hunt row's leaves_when, frees or owner changed without a _row_edits entry", not v, len(v))

# ── (2) the rule on small copies ────────────────────────────────────────────────────────────────────────────────
def row(i, **kw):
    r = {"id": "hunt-x-%d" % i, "key": "hunt-x-%d" % i, "area": "programs", "reason": "the page refused the read",
         "owner": "Programs", "recheck_on": "2026-12-20", "found_on": "2026-12-10", "recheck_note": "first look",
         "leaves_when": "each preview is read and its programs are loaded", "frees": {"n": 1, "what": "programs"},
         "source": "s", "actions": ["No source"]}
    r.update(kw)
    return r


BASE = {"totals": {"rows": 2, "by_area": {"programs": 2}}, "gaps": [], "rows": [row(1), row(2)], "_edits": "prose"}


def head(**changes):
    d = copy.deepcopy(BASE)
    for rid, kw in changes.items():
        next(r for r in d["rows"] if r["id"] == rid.replace("_", "-")).update(kw)
    return d


def entry(field, before, **kw):
    e = {"id": "hunt-x-1", "kind": "correct", "fields": [field], "reason": "the count was read from the wrong line",
         "on": "2026-12-16", "by": "S821", "before": {field: before}}
    e.update(kw)
    return e


NEW = {"leaves_when": "the rotation has sent every college a capture", "frees": {"n": 5, "what": "programs"}, "owner": "Sam"}
check("the same file: nothing to say", h.violations(BASE, copy.deepcopy(BASE)) == [])
for f, val in NEW.items():
    d = head(hunt_x_1={f: val})
    v = h.violations(BASE, d)
    check("%s changed with no record: one violation that names the row and the field" % f,
          len(v) == 1 and "hunt-x-1" in v[0] and f in v[0], v)
    d["_row_edits"] = [entry(f, BASE["rows"][0][f])]
    check("%s changed with its entry (reason and the value before): passes" % f, h.violations(BASE, d) == [], h.violations(BASE, d))
    d["_row_edits"] = [entry(f, BASE["rows"][0][f], reason="")]
    check("%s: an entry with no reason does not excuse it" % f, len(h.violations(BASE, d)) >= 1)
    d["_row_edits"] = [entry(f, "something else")]
    check("%s: an entry whose value before is not main's does not excuse it" % f, len(h.violations(BASE, d)) == 1)
    d["_row_edits"] = [entry("recheck_on" if f != "owner" else "frees", BASE["rows"][0][f])]
    check("%s: an entry for another field does not excuse it" % f, len(h.violations(BASE, d)) == 1)
    d["_row_edits"] = [entry(f, BASE["rows"][0][f], id="hunt-x-2")]
    check("%s: an entry for another row does not excuse it" % f, len(h.violations(BASE, d)) == 1)
    old = dict(copy.deepcopy(BASE), _row_edits=[entry(f, BASE["rows"][0][f])])
    d["_row_edits"] = [entry(f, BASE["rows"][0][f])]
    check("%s: an entry main already had does not excuse a new change" % f, len(h.violations(old, d)) == 1)

free = head(hunt_x_1={"recheck_on": "2027-01-05", "recheck_note": "looked again", "note": "n", "reason": "reworded",
                      "source": "s", "examples": ["a"], "kind": "k"})
check("recheck dates, notes and the other fields change freely", h.violations(BASE, free) == [], h.violations(BASE, free))
gone = copy.deepcopy(BASE); gone["rows"] = gone["rows"][:1]
check("a row that left is not a rewrite", h.violations(BASE, gone) == [])
more = copy.deepcopy(BASE); more["rows"].append(row(3, leaves_when="anything", owner="Sam"))
check("a new row is free to say anything", h.violations(BASE, more) == [])
two = head(hunt_x_1={"leaves_when": "a", "owner": "Sam"}, hunt_x_2={"frees": {"n": 9, "what": "programs"}})
check("three guarded changes are three violations", len(h.violations(BASE, two)) == 3, h.violations(BASE, two))

fold = copy.deepcopy(gone)
fold["rows"] = [r for r in copy.deepcopy(BASE["rows"]) if r["id"] == "hunt-x-2"]
fold["_row_edits"] = [{"id": "hunt-x-1", "kind": "fold", "into": "hunt-x-2", "reason": "the same pages, counted once",
                       "on": "2026-12-16", "by": "S821", "before": {"leaves_when": "x"}}]
check("a fold that left the list and names a row on it passes", h.violations(BASE, fold) == [], h.violations(BASE, fold))
bad = copy.deepcopy(fold); bad["_row_edits"][0]["into"] = "hunt-x-9"
check("a fold into a row that is not on the list fails", len(h.violations(BASE, bad)) == 1)
bad = copy.deepcopy(BASE); bad["_row_edits"] = copy.deepcopy(fold["_row_edits"])
check("a fold whose row is still on the list fails", len(h.violations(BASE, bad)) == 1)
bad = copy.deepcopy(BASE); bad["_row_edits"] = [{"id": "hunt-x-1", "kind": "rewrite", "reason": "a long enough reason"}]
check("an entry of an unknown kind fails", len(h.violations(BASE, bad)) == 1)

# ── (3) the writer, on a temporary copy ─────────────────────────────────────────────────────────────────────────
with tempfile.TemporaryDirectory() as tmp:
    path = os.path.join(tmp, "seeds.json")
    with open(path, "w", encoding="utf-8") as f:
        f.write(h.dump(BASE))
    h.PATH = path

    def run(*argv):
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                h.main(list(argv))
            return None
        except SystemExit as e:
            return str(e)

    def now():
        return h.load(path)

    rowfile = os.path.join(tmp, "row.json")

    def write_row(r):
        with open(rowfile, "w", encoding="utf-8") as f:
            json.dump(r, f)

    write_row(row(1, leaves_when="a different exit test"))
    msg = run("add", rowfile, "--by", "S821")
    check("add refuses an id that is already a row, and says to give the later state its own id",
          msg and "already a row" in msg and now() == BASE, msg)

    write_row(row(3, leaves_when=NEW["leaves_when"], frees=NEW["frees"]))
    check("add --replaces needs a reason", "reason" in (run("add", rowfile, "--replaces", "hunt-x-1", "--by", "S821") or ""))
    check("add --replaces: runs", run("add", rowfile, "--replaces", "hunt-x-1", "--reason",
                                      "the exit test widened to the whole rotation", "--by", "S821") is None)
    d = now()
    ids = [r["id"] for r in d["rows"]]
    check("add --replaces: the old row stays exactly as it was", d["rows"][0] == BASE["rows"][0] and ids == ["hunt-x-1", "hunt-x-2", "hunt-x-3"])
    check("add --replaces: the new row names the one it replaces", d["rows"][2].get("replaces") == "hunt-x-1")
    check("add --replaces: totals recounted", d["totals"] == {"rows": 3, "by_area": {"programs": 3}})
    check("add --replaces: passes the rule", h.violations(BASE, d) == [], h.violations(BASE, d))

    check("fold: runs", run("fold", "hunt-x-2", "--into", "hunt-x-3", "--reason", "the same pages as the rotation row",
                            "--by", "S821") is None)
    d = now()
    e = d["_row_edits"][-1]
    check("fold: the row leaves and _row_edits keeps what it was waiting for",
          [r["id"] for r in d["rows"]] == ["hunt-x-1", "hunt-x-3"] and e["kind"] == "fold" and e["into"] == "hunt-x-3"
          and e["before"] == {f: BASE["rows"][1][f] for f in h.GUARDED})
    check("fold: totals recounted and the rule passes", d["totals"]["rows"] == 2 and h.violations(BASE, d) == [])

    check("correct: refuses a free field", "changes freely" in (run("correct", "hunt-x-1", "--field", "recheck_note",
          "--value", "x", "--reason", "a long enough reason", "--by", "S821") or ""))
    check("correct: a reason is a sentence", "sentence" in (run("correct", "hunt-x-1", "--field", "owner", "--value", "Sam",
          "--reason", "typo", "--by", "S821") or ""))
    check("correct: runs", run("correct", "hunt-x-1", "--field", "frees", "--value", '{"n": 2, "what": "programs"}',
                               "--reason", "the count missed the second preview", "--by", "S821") is None)
    d = now()
    check("correct: the row changed and the entry holds the value before",
          d["rows"][0]["frees"] == {"n": 2, "what": "programs"} and d["_row_edits"][-1]["before"] == {"frees": {"n": 1, "what": "programs"}})
    check("correct: passes the rule; the same change with the entry removed does not",
          h.violations(BASE, d) == [] and len(h.violations(BASE, dict(d, _row_edits=d["_row_edits"][:-1]))) == 1)

    n_before = len(d["_row_edits"])
    check("recheck: runs", run("recheck", "hunt-x-1", "--on", "2027-01-05", "--note", "looked again") is None)
    d = now()
    check("recheck: date and note change, no entry is needed or written",
          d["rows"][0]["recheck_on"] == "2027-01-05" and d["rows"][0]["recheck_note"] == "looked again"
          and len(d["_row_edits"]) == n_before and h.violations(BASE, d) == [])
    check("close: a reason is a sentence", "sentence" in (run("close", "hunt-x-3", "--reason", "done", "--by", "S833") or ""))
    check("close: refuses a row that is not on the list", "no such row" in (run("close", "hunt-x-9", "--reason",
          "the five are read and loaded", "--by", "S833") or ""))
    prev = copy.deepcopy(d)  # a close PR is compared with main as it stood just before it
    keep = copy.deepcopy([r for r in d["rows"] if r["id"] == "hunt-x-3"][0])
    check("close: runs", run("close", "hunt-x-3", "--reason", "the five are read, loaded and live", "--by", "S833") is None)
    d = now()
    e = d["_row_edits"][-1]
    check("close: the row leaves and _row_edits keeps what it was waiting for and why it is done",
          [r["id"] for r in d["rows"]] == ["hunt-x-1"] and e["kind"] == "close" and e["id"] == "hunt-x-3"
          and e["before"] == {f: keep[f] for f in h.GUARDED if f in keep} and e["reason"].startswith("the five"))
    check("close: totals recounted and the rule passes", d["totals"]["rows"] == 1 and h.violations(prev, d) == [],
          h.violations(prev, d))
    bad = copy.deepcopy(d); bad["rows"].append(keep)
    check("a close whose row is still on the list fails", len(h.violations(prev, bad)) == 1, h.violations(prev, bad))
    with open(path, encoding="utf-8") as f:
        check("the file is written the way it is kept", f.read() == h.dump(d))
    r = subprocess.run([sys.executable, os.path.join(ROOT, "tests", "area_hunt_seeds_totals_test.py"), path],
                       capture_output=True, text=True)
    check("what the writer leaves passes the seed totals test", r.returncode == 0, r.stdout[-300:])
    h.PATH = os.path.join(ROOT, *h.REL.split("/"))

# The real file, with a row replaced and one folded, still builds the Collect hunts.
sys.path.insert(0, os.path.join(ROOT, "kb"))
with tempfile.TemporaryDirectory() as tmp:
    import _collect_hunts as ch  # noqa: E402
    d = h.load()
    d["rows"][0]["replaces"] = d["rows"][1]["id"]
    d["_row_edits"] = [{"id": "x", "kind": "fold", "into": d["rows"][0]["id"], "reason": "the same pages", "before": {}}]
    os.makedirs(os.path.join(tmp, "kb", "reference"))
    with open(os.path.join(tmp, *h.REL.split("/")), "w", encoding="utf-8") as f:
        f.write(h.dump(d))
    got = ch._seed_file_rows(tmp, ch.SEEDS)
    check("the Commons build reads a file that carries _row_edits and a replaces field", len(got) == len(d["rows"]), len(got))

# ── (4) the merge COBIx named on #4707 ──────────────────────────────────────────────────────────────────────────
def show(ref):
    r = subprocess.run(["git", "show", "%s:%s" % (ref, h.REL)], cwd=ROOT, capture_output=True, text=True)
    return json.loads(r.stdout) if r.returncode == 0 else None


M = "d3d8ea236cdd8e85f17cb28d48bfc239bb869f39"
after, before = show(M), show(M + "^")
if after is None or before is None:
    print("NOTE git does not have %s here (a shallow checkout); the #4707 replay was not run" % M[:8])
else:
    v = h.violations(before, after)
    check("#4707's merge fails against its parent on the merritt-columbia rotation row's leaves_when and frees",
          any("hunt-programs-rotation-captures-merritt-columbia-s803n: leaves_when" in x for x in v)
          and any("hunt-programs-rotation-captures-merritt-columbia-s803n: frees" in x for x in v), v)

# A new row's examples are a list of up to three strings (#5009: three rows carried one string each, and the Commons
# build's row test failed on the handoff PR).
def _refused(row):
    try:
        h._need(dict(row), {"rows": []})
    except SystemExit:
        return True
    return False


_ROW = {"id": "hunt-x", "area": "programs", "reason": "r", "owner": "The CPL queue (nightly)",
        "recheck_on": "2026-12-18", "found_on": "2026-12-17", "leaves_when": "w",
        "source": "s", "frees": {"n": 1, "what": "programs"}, "actions": ["No source"]}
check("add refuses examples given as one string", _refused(dict(_ROW, examples="a; b; c")))
check("add refuses four examples", _refused(dict(_ROW, examples=["a", "b", "c", "d"])))
check("add takes a list of up to three examples, or none",
      not _refused(dict(_ROW, examples=["a", "b", "c"])) and not _refused(_ROW))
# The rest of what tests/commons_hunts.test.js asks of every row: #5958's row had no quick action, and main went red (S881).
check("add refuses a row with no quick action, or one given as a string",
      _refused(dict(_ROW, actions=[])) and _refused({k: v for k, v in _ROW.items() if k != "actions"})
      and _refused(dict(_ROW, actions="No source")) and _refused(dict(_ROW, actions=[" "])))
check("add refuses a row with no source, or with no number of what it frees",
      _refused(dict(_ROW, source="")) and _refused(dict(_ROW, frees={"what": "programs"})) and _refused(dict(_ROW, frees=None))
      and not _refused(dict(_ROW, frees={"n": 0, "what": "programs"})))

if FAILS:
    print("%d of %d FAILED" % (len(FAILS), N[0]))
    sys.exit(1)
# ── (5) a pull request's short run, on a checkout one commit deep ───────────────────────────────────────────────
# #5644 (December 28, 2026) changed a row's owner with no record. Its short run ran this file with no base, on a checkout
# with no history, so nothing was compared and it passed.
with tempfile.TemporaryDirectory() as tmp:
    up, one = os.path.join(tmp, "up"), os.path.join(tmp, "one")

    def g(cwd, *a):
        r = subprocess.run(("git", "-c", "user.name=t", "-c", "user.email=t@example.org", "-c", "commit.gpgsign=false") + a,
                           cwd=cwd, capture_output=True, text=True)
        if r.returncode:
            raise SystemExit("git %s: %s" % (" ".join(a), r.stderr[:300]))
        return r.stdout.strip()

    def put(d, msg):
        os.makedirs(os.path.join(up, os.path.dirname(h.REL)), exist_ok=True)
        with open(os.path.join(up, h.REL), "w", encoding="utf-8") as f:
            json.dump(d, f)
        g(up, "add", "-A")
        g(up, "commit", "-q", "-m", msg)

    os.makedirs(up)
    g(up, "init", "-q", "-b", "main")
    g(up, "config", "uploadpack.allowAnySHA1InWant", "true")
    put(BASE, "main")
    main_sha = g(up, "rev-parse", "HEAD")
    g(up, "checkout", "-q", "-b", "change")
    put(head(hunt_x_1={"owner": "Courses"}), "an owner changed with no record")
    g(up, "checkout", "-q", "-b", "merged", "main")
    g(up, "merge", "-q", "--no-ff", "-m", "the merge a pull request's run checks out", "change")
    g(tmp, "clone", "-q", "--depth=1", "--branch", "merged", "file://" + up, one)
    check("the short run's checkout holds no merge base, so the old way compared nothing", h.base_text(None, one) is None)
    got = h.pull_request_base(one, {"GITHUB_EVENT_NAME": "pull_request"})
    check("a pull request's run finds the main it was merged onto", got == main_sha, got)
    text = h.base_text(got, one)
    check("and reads main's copy, fetched for it", text is not None and json.loads(text) == BASE)
    v = h.violations(json.loads(text or "{}"), h.load(os.path.join(one, h.REL)))
    check("so an owner changed with no record is caught there", len(v) == 1 and "owner" in v[0], v)
    check("a push to main names no such base", h.pull_request_base(one, {"GITHUB_EVENT_NAME": "push"}) is None)

print("all %d passed" % N[0])
