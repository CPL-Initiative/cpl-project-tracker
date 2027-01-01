#!/usr/bin/env python3
"""Guard for scripts/close_job_rulings.py (S778, issue #4309 section 2: a job ruling ends itself).

WHAT THIS GUARDS (each failed on main a11cadb5c, where the script did not exist):
  (C1) on a fixture repository, an entry waiting on a merged "#N", a branch gone from origin, or a hunt row gone from
       kb/status/collect_hunts.json gets done_at (the run's UTC time) and done_in naming each reference;
  (C2) an entry waiting on an open pull request, a branch origin still has, an open hunt row, any one open reference
       among done ones, or plain words with no reference stays open, and nothing is ever deleted;
  (C3) an entry already ended, and an entry that is not a job ruling, are left as they are;
  (C4) the committed file's job rulings parse: each names at least one reference or says in words what it waits on,
       and an ended one names where it was done;
  (C5) commons-data-main.yml runs the script in rebuild(), before the first builder, and stages the file;
  (C6) on a shallow history, an open entry waiting on a #N from before the history's oldest commit prints a ::warning
       (COBIx on #4313, 2026-12-07: fetch-depth 100 sees about 30 hours of main);
  (C7) an entry that waits on a college ends only when the college's course outlines are loaded, never because its hunt
       key left a build, and one a build ended that way is reopened (Sam, Dec 31, 2026: Pasadena City, Dec 19);
  (C9) the outlines are the college's own: an SLO report, a program page, a list of SLOs, a catalog page, one outline
       found elsewhere or a load taken back ends nothing, and an entry that ended on one is reopened (Jan 1, 2027: Cañada
       College's SLO report ended Sam's request for its outlines);
  (C8) every job ruling carries its question key, and a request to a college says export or access.

Run from repo root: python3 tests/close_job_rulings_test.py
"""
import contextlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import close_job_rulings as C  # noqa: E402

results = []


def check(name, ok, why=""):
    results.append((name, bool(ok), why))


def git(cwd, *args):
    r = subprocess.run(["git", "-C", cwd] + list(args), capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError("git %s: %s" % (" ".join(args), r.stderr))
    return r.stdout


def entry(key, applies_in, **extra):
    e = {"job": "topfix", "item_key": "JOB:topfix|" + key, "field": "job_ruling", "date": "2026-12-05", "who": "Sam",
         "words": "sample", "source": "https://example.org/sample", "applies_in": applies_in, "done_at": None, "done_in": None}
    e.update(extra)
    return e


# ── C1-C3: a fixture repository with an origin ─────────────────────────────
with tempfile.TemporaryDirectory() as d:
    origin, work = os.path.join(d, "origin.git"), os.path.join(d, "work")
    git(d, "init", "-q", "--bare", origin)
    git(d, "init", "-q", work)
    for k, v in (("user.name", "test"), ("user.email", "test@example.org"), ("commit.gpgsign", "false")):
        git(work, "config", k, v)
    git(work, "remote", "add", "origin", origin)
    os.makedirs(os.path.join(work, "kb", "reference"))
    os.makedirs(os.path.join(work, "kb", "status"))
    with open(os.path.join(work, "kb", "status", "collect_hunts.json"), "w") as f:
        json.dump({"rows": [{"id": "hunt-sample-open", "key": "sample|hunt-sample-open"}, {"key": "outline_source|Sample College"}]}, f)
    with open(os.path.join(work, "kb", "reference", "area_hunt_seeds.json"), "w") as f:
        json.dump({"rows": [{"id": "hunt-sample-seeded", "key": "hunt-sample-seeded"}]}, f)
    # Each college with what its load took, how many courses it gave, and how many the live counts show. Loaded College
    # handed over outlines that print SLOs alone (Hartnell College, Dec 21, 2026). Gone College, whose hunt row is on no
    # build, has nothing live (Pasadena City College, Dec 19, 2026), though a load of its outlines left a receipt.
    LOADS = [("Loaded College", {"system": "handover", "source_kind": "course_outline"}, 30, 3),
             ("Gone College", {"system": "curriqunet", "source_kind": "course_outline"}, 30, 0),
             ("Report College", {"system": "slo_report", "source_kind": "other"}, 307, 204),
             ("List College", {"system": "slo_spreadsheet_pdf", "source_kind": "course_outline"}, 300, 200),
             ("Page College", {"system": "program_page"}, 300, 200),
             ("Catalog College", {"system": "elumen", "source_kind": "catalog"}, 300, 200),
             ("One Outline College", {"system": "pdf", "source_kind": "course_outline"}, 1, 1),
             ("Older Read College", {"collects": ["slo", "objective"]}, 300, 200)]
    os.makedirs(os.path.join(work, "kb", "receipts"))
    for i, (college, head, n, _) in enumerate(LOADS):
        read = "kb/course_outcomes/sample_%d/read_1_p1of1.json" % i
        os.makedirs(os.path.dirname(os.path.join(work, read)))
        with open(os.path.join(work, read), "w") as f:
            json.dump(dict(head, run="1", rows=[]), f)
        with open(os.path.join(work, "kb", "receipts", "course_outcomes_sample_%d_1.json" % i), "w") as f:
            json.dump({"reads": [read], "inserted_keys": [{"college": college, "kind": "slo", "course_code": "SAMP %d" % c} for c in range(n)]}, f)
    with open(os.path.join(work, "kb", "status", "commons_data.json"), "w") as f:
        json.dump({"live": {"colleges": {str(i): {"names": [college], "outcomes": {"slo_courses_on_active": live, "objective_courses_on_active": 0}}
                                         for i, (college, _, _, live) in enumerate(LOADS)}}}, f)
    rulings = {"rulings": [
        entry("hunt-seeded", "hunt-sample-seeded"),
        entry("pr-merged", "#9001"),
        entry("branch-gone", "claude/sample-gone"),
        entry("hunt-closed", "hunt-sample-closed (recheck 2026-12-08)"),
        entry("mixed-done", "#9001 (branch claude/sample-gone)"),
        entry("pr-open", "#9002"),
        entry("branch-open", "claude/sample-open"),
        entry("hunt-open", "hunt-sample-open"),
        entry("hunt-key-open", "reply (hunt key outline_source|Sample College)"),
        entry("hunt-key-gone", "reply (hunt key outline_source|Gone College)"),
        entry("hunt-key-loaded", "reply (hunt key outline_source|Loaded College)"),
        entry("ended-by-key", "reply (hunt key outline_source|Gone College)", done_at="2026-12-20T07:58:16Z", done_in=["hunt row outline_source|Gone College closed"]),
        entry("ended-by-key-loaded", "reply (hunt key outline_source|Loaded College)", done_at="2026-12-20T07:58:16Z", done_in=["hunt row outline_source|Loaded College closed"]),
        entry("ended-by-outlines", "reply (hunt key outline_source|Loaded College)", done_at="2026-12-21T22:08:03Z", done_in=["course outlines loaded at Loaded College"]),
        entry("ended-by-report", "reply (hunt key outline_source|Report College)", done_at="2027-01-01T13:38:48Z", done_in=["course outlines loaded at Report College"]),
        entry("mixed-open", "#9001, hunt-sample-open"),
        entry("words", "Sample College's reply to Sam's access request"),
        entry("ended", "#9002", done_at="2026-12-01T00:00:00Z", done_in=["#9000"]),
        {"job": "held", "item_key": "SUBJ:sample|X|credit", "field": "subject_decision", "applies_in": "#9001"},
    ] + [entry(college, "reply (hunt key outline_source|%s)" % college) for college, _, _, _ in LOADS]}
    with open(os.path.join(work, "kb", "reference", "rulings_waiting.json"), "w") as f:
        json.dump(rulings, f)
    git(work, "add", "-A")
    git(work, "commit", "-q", "-m", "Seed the fixture")
    git(work, "commit", "-q", "--allow-empty", "-m", "Sample work lands (#9001)")
    git(work, "commit", "-q", "--allow-empty", "-m", "Sample note naming #9002 mid-line, not merged")
    git(work, "push", "-q", "origin", "HEAD:refs/heads/main")
    git(work, "push", "-q", "origin", "HEAD:refs/heads/claude/sample-gone")
    git(work, "push", "-q", "origin", "HEAD:refs/heads/claude/sample-open")
    git(work, "push", "-q", "origin", ":refs/heads/claude/sample-gone")

    rc = C.main(["--root", work, "--now", "2026-12-08T14:00:00Z"])
    with open(os.path.join(work, "kb", "reference", "rulings_waiting.json")) as f:
        out = {e["item_key"]: e for e in json.load(f)["rulings"]}
    k = lambda s: "JOB:topfix|" + s  # noqa: E731
    check("(C1) the script exits clean", rc == 0, rc)
    check("(C1) a merged #N ends the entry, done in #N", out[k("pr-merged")]["done_at"] == "2026-12-08T14:00:00Z"
          and out[k("pr-merged")]["done_in"] == ["#9001"], out[k("pr-merged")])
    check("(C1) a branch gone from origin ends the entry", out[k("branch-gone")]["done_in"] == ["branch claude/sample-gone gone"]
          and out[k("branch-gone")]["done_at"], out[k("branch-gone")])
    check("(C1) a hunt row gone from collect_hunts.json ends the entry", out[k("hunt-closed")]["done_in"] == ["hunt row hunt-sample-closed closed"]
          and out[k("hunt-closed")]["done_at"], out[k("hunt-closed")])
    check("(C1) every reference done ends the entry and names each", out[k("mixed-done")]["done_in"] == ["#9001", "branch claude/sample-gone gone"],
          out[k("mixed-done")])
    check("(C2) a hunt row seeded in area_hunt_seeds.json but not yet built stays open",
          out[k("hunt-seeded")]["done_at"] is None, out[k("hunt-seeded")])
    check("(C7) ⭐ a request to a college stays open when its hunt row leaves a build and nothing is loaded there (Sam, Dec 31, 2026)",
          out[k("hunt-key-gone")]["done_at"] is None and out[k("hunt-key-gone")]["done_in"] is None, out[k("hunt-key-gone")])
    check("(C7) it ends once the college's outlines are loaded, and says so",
          out[k("hunt-key-loaded")]["done_in"] == ["course outlines loaded at Loaded College"], out[k("hunt-key-loaded")])
    check("(C7) ⭐ an entry a build ended because the key was missing is reopened while nothing is loaded; a loaded college's stays ended",
          out[k("ended-by-key")]["done_at"] is None and out[k("ended-by-key")]["done_in"] is None
          and out[k("ended-by-key-loaded")]["done_at"] == "2026-12-20T07:58:16Z", [out[k("ended-by-key")], out[k("ended-by-key-loaded")]])
    for college, why in (("Report College", "an SLO report loaded (Cañada College, Jan 1, 2027)"),
                         ("List College", "a list of SLOs loaded, filed as course_outline (San Bernardino Valley College)"),
                         ("Page College", "its program pages loaded (American River College)"),
                         ("Catalog College", "its catalog's course pages loaded (College of the Siskiyous)"),
                         ("One Outline College", "one outline found elsewhere loaded"),
                         ("Gone College", "a load of its outlines was taken back, and its receipt stays")):
        check("(C9) ⭐ a request for outlines stays open when " + why,
              out[k(college)]["done_at"] is None and out[k(college)]["done_in"] is None, out[k(college)])
    check("(C9) ⭐ one that ended on an SLO report is reopened; one that ended on outlines stays ended",
          out[k("ended-by-report")]["done_at"] is None and out[k("ended-by-report")]["done_in"] is None
          and out[k("ended-by-outlines")]["done_at"] == "2026-12-21T22:08:03Z", [out[k("ended-by-report")], out[k("ended-by-outlines")]])
    check("(C9) outlines end it, whether they print SLOs alone or come from a read that names no system or kind",
          all(out[k(c)]["done_in"] == ["course outlines loaded at " + c] for c in ("Loaded College", "Older Read College")),
          [out[k("Loaded College")], out[k("Older Read College")]])
    for s in ("pr-open", "branch-open", "hunt-open", "hunt-key-open", "mixed-open", "words"):
        check("(C2) %s stays open" % s, out[k(s)]["done_at"] is None and out[k(s)]["done_in"] is None, out[k(s)])
    check("(C2) nothing is deleted", len(out) == len(rulings["rulings"]), len(out))
    check("(C2) a #N named mid-line is not a merge", "#9002" not in (C.merged_prs(work, "HEAD") or set()), C.merged_prs(work, "HEAD"))
    check("(C3) an ended entry keeps its done_at and done_in", out[k("ended")]["done_at"] == "2026-12-01T00:00:00Z"
          and out[k("ended")]["done_in"] == ["#9000"], out[k("ended")])
    check("(C3) an entry that is not a job ruling is left alone", "done_at" not in out["SUBJ:sample|X|credit"], out["SUBJ:sample|X|credit"])

    # (C6) A shallow history that stops after an open entry's date says so with a ::warning (COBIx on #4313: the
    # workflow fetches main at depth 100, so an older merge would leave its ruling waiting with no word).
    shallow = os.path.join(d, "shallow")
    subprocess.run(["git", "clone", "-q", "--depth", "1", "file://" + work, shallow], check=True, capture_output=True)
    floor = C.shallow_floor(shallow, "HEAD")
    check("(C6) shallow_floor reads a shallow clone's oldest commit date, and None on a whole history",
          bool(floor) and re.match(r"^\d{4}-\d{2}-\d{2}$", floor) and C.shallow_floor(work, "HEAD") is None, floor)
    with open(os.path.join(shallow, "kb", "reference", "rulings_waiting.json"), "w") as f:
        json.dump({"rulings": [entry("old-wait", "#9050", date="2026-01-01"), entry("new-wait", "#9051", date="2999-01-01")]}, f)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        C.main(["--root", shallow, "--now", "2026-12-08T14:00:00Z", "--dry-run"])
    said = buf.getvalue()
    check("(C6) ⭐ an open entry ruled before the shallow floor gets a ::warning naming it and its #N",
          re.search(r"^::warning file=kb/reference/rulings_waiting\.json::close_job_rulings: JOB:topfix\|old-wait waits on #9050", said, re.M), said)
    whole = []
    C.close({"rulings": [entry("x", "#9050", date="2026-01-01")]}, work, warnings=whole)
    check("(C6) an entry ruled after the floor, and every entry on a whole history, get none",
          "new-wait" not in said and whole == [], [said, whole])

    # Files that cannot be read end nothing and reopen nothing: a read a receipt names, the receipts, the live counts.
    def nothing_moves():
        doc = {"rulings": [entry("unread", "reply (hunt key outline_source|Loaded College)"),
                           entry("unread-ended", "x", done_at="2026-12-20T07:58:16Z", done_in=["hunt row outline_source|Loaded College closed"])]}
        return C.reopen(doc, work) == [] and C.close(doc, work, now="2026-12-08T15:00:00Z") == [] and doc["rulings"][1]["done_at"]

    os.remove(os.path.join(work, "kb", "course_outcomes", "sample_0", "read_1_p1of1.json"))
    check("(C9) with a read gone, its college's entry neither ends nor reopens", nothing_moves())
    shutil.rmtree(os.path.join(work, "kb", "receipts"))
    check("(C9) with no receipt on file, a college's entry neither ends nor reopens", nothing_moves())
    os.remove(os.path.join(work, "kb", "status", "commons_data.json"))
    check("(C7) with no live count on file, a college's entry neither ends nor reopens", nothing_moves())

    # A remote that cannot be read counts as not done.
    git(work, "remote", "set-url", "origin", os.path.join(d, "missing.git"))
    doc = {"rulings": [entry("unreadable", "claude/sample-gone")]}
    C.close(doc, work, now="2026-12-08T15:00:00Z")
    check("(C2) a branch ls-remote cannot read stays open", doc["rulings"][0]["done_at"] is None, doc["rulings"][0])

check("(C1) references: #N, a claude/ branch and a hunt row, each once; none in plain words",
      C.references("#4307 (branch claude/s777-gavilan-citrus-cor), hunt-programs-a2. #4307")
      == [("pr", "4307"), ("branch", "claude/s777-gavilan-citrus-cor"), ("hunt", "hunt-programs-a2")]
      and C.references("Pasadena City College's reply to Sam's access request") == [], C.references("#4307 hunt-programs-a2."))
check("(C1) a hunt key after the words hunt key names its college, whole",
      C.references("Pasadena City College's reply to Sam's access request (hunt key outline_source|Pasadena City College)")
      == [("college", "Pasadena City College")],
      C.references("Pasadena City College's reply to Sam's access request (hunt key outline_source|Pasadena City College)"))

# ── C4: the committed file ────────────────────────────────────────────────
with open(os.path.join(ROOT, "kb", "reference", "rulings_waiting.json"), encoding="utf-8") as f:
    R = json.load(f)
jr = [e for e in R["rulings"] if e.get("field") == "job_ruling"]
check("(C4) the committed file holds job rulings, each with applies_in", jr and all(e.get("applies_in") for e in jr),
      [e.get("item_key") for e in jr if not e.get("applies_in")])
check("(C4) an entry that names no reference says its wait in words with no pull request or branch the script misread",
      all(not re.search(r"#\s*\d|claude/|hunt-", e["applies_in"]) for e in jr if not C.references(e["applies_in"])),
      [e["item_key"] for e in jr if not C.references(e["applies_in"])])
check("(C4) an ended committed entry names where it was done", all(e.get("done_in") for e in jr if e.get("done_at")),
      [e["item_key"] for e in jr if e.get("done_at") and not e.get("done_in")])

again = [e["item_key"] for e in C.reopen(json.loads(json.dumps(R)), ROOT)]
check("(C7) (C9) ⭐ no committed entry is ended while its college's own outlines are not loaded", again == [], again)


def committed(name):
    with open(os.path.join(ROOT, "kb", "receipts", name), encoding="utf-8") as f:
        return json.load(f)["reads"]


check("(C9) the committed loads read as they are: Hartnell's outlines of Dec 21, 2026 and Cañada's SLO report of Jan 1, 2027",
      C.read_outlines(ROOT, committed("course_outcomes_hartnell_handover_50896956682.json")) is True
      and C.read_outlines(ROOT, committed("course_outcomes_canada_slo_reports_53143124465.json")) is False)
check("(C9) a load that names no read is no load of outlines", C.read_outlines(ROOT, []) is False and C.read_outlines(ROOT, None) is False)
with open(os.path.join(ROOT, "outcome_source_words.js"), encoding="utf-8") as f:
    printed = set(re.findall(r"(\w+):", re.search(r"var PRINTED = \{(.*?)\};", f.read(), re.S).group(1)))
check("(C9) the systems that are no outline are the ones the pages name as such (outcome_source_words.js PRINTED)",
      C.NOT_OUTLINES == printed, sorted(C.NOT_OUTLINES ^ printed))
check("(C8) every job ruling carries its question key, and every request to a college says which it is",
      all(e.get("question") for e in jr) and all(e.get("request") in ("export", "access") for e in jr if e["job"] == "cor"),
      [e["item_key"] for e in jr if not e.get("question") or (e["job"] == "cor" and not e.get("request"))])

# ── C5: the workflow ──────────────────────────────────────────────────────
with open(os.path.join(ROOT, ".github", "workflows", "commons-data-main.yml"), encoding="utf-8") as f:
    wf = f.read()
rb = wf[wf.find("rebuild() {"):]
check("(C5) commons-data-main.yml runs the closer in rebuild(), before the first builder, and stages the file",
      0 <= rb.find("python3 scripts/close_job_rulings.py") < rb.find("python3 kb/_build_local_subject_titles.py")
      and "git add kb/reference/rulings_waiting.json" in rb, rb[:400])

pass_n = sum(1 for r in results if r[1])
for name, ok, why in results:
    print(("  ok  " if ok else "FAIL  ") + name + ("" if ok or not why else "\n        > " + str(why)))
print("\nclose_job_rulings_test.py: %d/%d checks passed" % (pass_n, len(results)))
sys.exit(0 if pass_n == len(results) else 1)
