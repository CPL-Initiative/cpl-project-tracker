#!/usr/bin/env python3
"""Guard for scripts/next_slo_colleges.py and kb/course_outcomes/queue.json (step 11 of
docs/reference/scheduled_sessions.md; Sam, 2026-11-01: "yes to SLO hints and the nightly
harvest").

The failures this guards: a loaded college read again; a college whose host prints no SLOs
queued every night; an unproven host read in full before a 12-page trial; a trial that found
nothing taken as a pass; a curriQunet index that read a different report from the one the
census found SLOs on; a filed read left unloaded; the queue out of articulation order; a
narrow recheck census hiding the wide census before it; and a verdict in queue.json that
names no college or no reason.

S761 (Sam, 2026-12-01: "Load, don't hold"; PR 1 of COBIx's stale-notes plan): a load receipt
is done only when the live Active-program gap is 0 or the census says the outline prints no
SLOs; a receipt with a gap is listed with its gap, ranked by gap; a queue.json verdict never
holds a college whose read is filed.

Run from repo root: python3 tests/next_slo_colleges_test.py
"""
import glob
import hashlib
import json
import os
import sys
import tempfile
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import next_slo_colleges as M  # noqa: E402

results = []


def check(name, ok, why=""):
    results.append((name, bool(ok), why))


def write(root, rel, data):
    path = os.path.join(root, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(data, f)


def college(root, slug, name, url, codes, elumen=None):
    cap = {"college": name, "catalog_url": url}
    if elumen:
        cap["elumen"] = {"catalog": elumen}
    write(root, "program_requirements_college/%s/capture.json" % slug, cap)
    write(root, "program_requirements_college/%s/records/1.json" % slug,
          {"college": name, "record": {"blocks": [{"courses": [{"code": c} for c in codes]}]}})


def live(root, by_slug, read_at="2026-12-01T21:56:57Z"):
    """kb/status/commons_data.json's live block: slug -> (course on a program active in COCIs, SLO courses on them, objectives)."""
    cols, lc = [], {}
    for i, (slug, (of, have, obj)) in enumerate(sorted(by_slug.items()), 1):
        cols.append({"id": i, "slug": slug, "name": slug})
        lc[str(i)] = {"program_courses": {"active_courses": of},
                      "outcomes": {"slo_courses_on_active": have, "objective_courses_on_active": obj}}
    write(root, "status/commons_data.json", {"colleges": cols, "live": {"read_at": read_at, "colleges": lc}})


def codes(n, subj="ABC"):
    return ["%s %d" % (subj, i) for i in range(1, n + 1)]


def fixture(root):
    names = ["Loaded", "Coast Two", "Eltrial", "Elpass", "Elnone", "Quiet", "Cq List", "Cq Swap",
             "Cq Outline", "No Folder", "Half Read", "Done Read", "Courseleaf"]
    # Articulations: index i articulates (13 - i) credentials, so the list order is the rank.
    creds = {}
    for k in range(13):
        creds["Cred %d" % k] = {"a": {str(i): [1.0, []] for i in range(13) if k < 13 - i}}
    write(root, "exhibits_adoption.json", {"colleges": names, "credentials": creds})
    college(root, "loaded", "Loaded", "https://catalog.cccd.edu/", codes(5))
    college(root, "coast_two", "Coast Two", "https://catalog.cccd.edu/", codes(850))
    college(root, "eltrial", "Eltrial", "https://elt.elumenapp.com/catalog/x", codes(30), elumen="x")
    college(root, "elpass", "Elpass", "https://elp.elumenapp.com/catalog/x", codes(30), elumen="x")
    college(root, "elnone", "Elnone", "https://eln.elumenapp.com/catalog/x", codes(30), elumen="x")
    college(root, "quiet", "Quiet", "https://elq.elumenapp.com/catalog/x", codes(30), elumen="x")
    college(root, "cq_list", "Cq List", "https://cql.example.edu/", codes(20))
    college(root, "cq_swap", "Cq Swap", "https://cqs.example.edu/", codes(20))
    college(root, "cq_outline", "Cq Outline", "https://cqo.example.edu/", codes(20))
    college(root, "half_read", "Half Read", "https://elh.elumenapp.com/catalog/x", codes(30), elumen="x")
    college(root, "done_read", "Done Read", "https://eld.elumenapp.com/catalog/x", codes(30), elumen="x")
    college(root, "courseleaf", "Courseleaf", "https://catalog.cl.edu/", codes(20))
    write(root, "course_outline_census/census_1.json", {"rows": [
        {"college": "Cq List", "cor_system": "curriqunet", "cor_access": "public", "cor_outline": "list_only",
         "cor_url": "https://cql.curriqunet.com/"},
        {"college": "Cq Swap", "cor_system": "curriqunet", "cor_access": "public", "cor_outline": "outline_with_slos",
         "cor_url": "https://cqs.curriqunet.com/",
         "cor_outline_url": "https://cqs.curriqunet.com/DynamicReports/AllFieldsReportByEntity/9?entityType=Course&reportId=4"},
        {"college": "Cq Outline", "cor_system": "curriqunet", "cor_access": "public", "cor_outline": "outline",
         "cor_url": "https://cqo.curriqunet.com/"},
        {"college": "Courseleaf", "cor_system": "none_found", "cor_access": "not_found", "cor_outline": "none_found"},
    ]})
    write(root, "course_outline_index/index_5.json", {
        "url": "https://cqs.curriqunet.com/", "coverage": {"cq_swap": {"courses": 20, "with_outline": 20}},
        "report_titles": [{"id": 493, "title": "Course Outline Report", "comparison": False, "read": True, "public": True},
                          {"id": 4, "title": "All Fields", "comparison": False, "read": False, "public": True}]})
    write(root, "receipts/course_outcomes_cccd_9.json",
          {"host": "cccd", "inserted_keys": [{"id": 1, "college": "Loaded", "course_code": "ABC 1"}]})
    live(root, {"loaded": (5, 5, 0)})
    write(root, "course_outcomes/queue.json", {"colleges": {
        "quiet": {"state": "none", "on": "2026-11-01", "by": "S0", "source": "trial 1", "why": "prints none"}}})

    def trial(run, slug, shapes):
        write(root, "course_outcomes/trial_%d/read.json" % run, {
            "run": str(run), "index": "catalog:" + slug, "slugs": slug, "complete": True,
            "rows": [{"status": 200, "shape": s} for s in shapes]})
    trial(11, "elpass", ["list"] * 9 + ["none"] * 3)
    trial(12, "elnone", ["none"] * 12)
    write(root, "course_outcomes/elh/read_21_p1of2.json", {"run": "21", "slugs": "half_read", "part": 1, "of": 2,
                                                          "complete": True, "rows": []})
    write(root, "course_outcomes/eld/read_22_p1of1.json", {"run": "22", "slugs": "done_read", "part": 1, "of": 1,
                                                          "complete": True, "rows": []})


with tempfile.TemporaryDirectory() as root:
    fixture(root)
    rows, census_file = M.queue(root)
    by = {r["college"]: r for r in rows}

    check("the list runs in articulation order",
          [r["articulations"] for r in rows] == sorted((r["articulations"] for r in rows), reverse=True))
    check("a college a load receipt names, with SLOs on every course on a program active in COCI, is done",
          by["Loaded"]["state"] == "done", by["Loaded"])
    check("a host a load proved reads in full, no trial",
          by["Coast Two"]["state"] == "read"
          and by["Coast Two"]["trigger"] == ("kb/course_outcomes/.run", ["catalog=coast_two", "parts=3"]),
          by["Coast Two"])
    check("an unproven eLumen host gets a 12-page trial first",
          by["Eltrial"]["state"] == "trial"
          and by["Eltrial"]["trigger"] == ("kb/course_outcomes/.run", ["catalog=eltrial", "trial=12"]),
          by["Eltrial"])
    check("a trial that parsed most pages opens the full read",
          by["Elpass"]["state"] == "read" and by["Elpass"]["trigger"][1] == ["catalog=elpass", "parts=1"], by["Elpass"])
    check("a trial that parsed nothing is never a pass, and asks for a verdict",
          by["Elnone"]["state"] == "trial" and by["Elnone"]["trigger"] is None and "none" in by["Elnone"]["why"],
          by["Elnone"])
    check("a verdict in queue.json skips the college with its reason",
          by["Quiet"]["state"] == "none" and "prints none" in by["Quiet"]["why"], by["Quiet"])
    check("a public curriQunet host with no index gets the index run",
          by["Cq List"]["state"] == "index"
          and by["Cq List"]["trigger"][0] == "kb/course_outline_index/.run"
          and "index=https://cql.curriqunet.com/" in by["Cq List"]["trigger"][1]
          and "slugs=cq_list" in by["Cq List"]["trigger"][1], by["Cq List"])
    check("an index that read another report than the census's SLO report is re-run on that report",
          by["Cq Swap"]["state"] == "reindex" and "report=^All Fields$" in by["Cq Swap"]["trigger"][1], by["Cq Swap"])
    check("a curriQunet outline that printed no SLO heading is skipped",
          by["Cq Outline"]["state"] == "skip" and "no SLO heading" in by["Cq Outline"]["why"], by["Cq Outline"])
    check("a college with no outline system is skipped", by["Courseleaf"]["state"] == "skip", by["Courseleaf"])
    check("a college with no harvest folder is skipped", by["No Folder"]["state"] == "skip", by["No Folder"])
    check("a read with a slice missing is reading, not load", by["Half Read"]["state"] == "reading", by["Half Read"])
    check("a complete read not yet loaded is the load, on its host folder",
          by["Done Read"]["state"] == "load" and by["Done Read"]["trigger"] == ("kb/course_outcomes/.load", ["host=eld"]),
          by["Done Read"])

    # S761: a receipt is done only at a zero live gap; a receipt with a gap is listed with it, ranked by gap.
    write(root, "receipts/course_outcomes_elumen_31.json", {"host": "eld", "inserted_keys": [
        {"id": 2, "college": "Elpass", "course_code": "ABC 1"}, {"id": 3, "college": "Eltrial", "course_code": "ABC 1"}]})
    live(root, {"loaded": (5, 5, 0), "elpass": (30, 18, 4), "eltrial": (30, 2, 0)})
    rows = M.queue(root)[0]
    by = {r["college"]: r for r in rows}
    check("⭐ GUARD: a receipt with a live gap is listed in state gap with its gap, never done",
          by["Elpass"]["state"] == "gap" and by["Elpass"]["gap"] == 12 and "18 of 30" in by["Elpass"]["why"]
          and by["Eltrial"]["state"] == "gap" and by["Eltrial"]["gap"] == 28, (by["Elpass"], by["Eltrial"]))
    check("GUARD: a gap row on a catalog route offers the reread, and it asks only for courses no filed read holds "
          "SLOs for (new_only=1; #4365's reread repeated 1,422 loaded pages for 2 new courses)",
          by["Elpass"]["trigger"] == ("kb/course_outcomes/.run", ["catalog=elpass", "parts=1", "new_only=1"]), by["Elpass"])
    check("a first read and a trial never carry new_only",
          "new_only=1" not in M.trigger("read", "x", 900)[1] and "new_only=1" not in M.trigger("read", "x", 900, trial=True, new_only=True)[1]
          and M.trigger("read", "x", 900, index={"path": "i.json", "slugs": "x"}, new_only=True)[1]
          == ["index=i.json", "slugs=x", "parts=3", "new_only=1"])
    tq = M.todo(rows)
    gaps = [r["college"] for r in tq if r["state"] == "gap"]
    check("the gaps come after the colleges with no rows yet, largest gap first",
          gaps == ["Eltrial", "Elpass"] and all(r["state"] != "gap" for r in tq[:len(tq) - len(gaps)]), [r["college"] for r in tq])
    check("--next still takes one college", len(tq[:1]) == 1)
    # The census says the outline prints no SLOs: done whatever the SLO gap, its objectives named.
    write(root, "course_outcomes/sdcce_like_recall.json", {"slugs": "eltrial", "pages": {
        "AUTO %d" % i: {"slo": 0, "objective": 3} for i in range(12)}})
    et = {r["college"]: r for r in M.queue(root)[0]}["Eltrial"]
    check("a college whose outline prints no SLOs (its page census) is done, its objectives named",
          et["state"] == "done" and "prints no SLOs" in et["why"] and "0 of 30" in et["why"], et)
    os.remove(os.path.join(root, "course_outcomes", "sdcce_like_recall.json"))
    os.remove(os.path.join(root, "receipts", "course_outcomes_elumen_31.json"))
    live(root, {"loaded": (5, 5, 0)})

    # S761: a queue.json verdict never holds a college whose read is filed (the files outrank the note).
    write(root, "course_outcomes/queue.json", {"colleges": {
        "quiet": {"state": "none", "on": "2026-11-01", "by": "S0", "source": "trial 1", "why": "prints none"},
        "done_read": {"state": "held", "on": "2026-11-18", "by": "S0", "source": "trial 2", "why": "prints none"}}})
    dr = {r["college"]: r for r in M.queue(root)[0]}["Done Read"]
    check("⭐ GUARD: a queue row does not block a college with a filed read", dr["state"] == "load" and "22" in dr["why"], dr)
    write(root, "course_outcomes/queue.json", {"colleges": {
        "quiet": {"state": "none", "on": "2026-11-01", "by": "S0", "source": "trial 1", "why": "prints none"}}})

    # S689 (the second reader on #3586): a full read queue.json's never_load names is never the load, with no verdict
    # row holding the college, even when it filed complete; a newer read beside it still is.
    write(root, "course_outcomes/queue.json", {"colleges": {
        "quiet": {"state": "none", "on": "2026-11-01", "by": "S0", "source": "trial 1", "why": "prints none"}},
        "never_load": {"22": "filed the table header as SLOs and no page to reparse"}})
    void = {r["college"]: r for r in M.queue(root)[0]}["Done Read"]
    check("GUARD: a read never_load names is never the load; the college goes back to its trial",
          void["state"] != "load" and "22" not in (M.filed(root)[0].get("done_read") or {}), void)
    write(root, "course_outcomes/eld/read_24_p1of1.json", {"run": "24", "slugs": "done_read", "part": 1, "of": 1,
                                                          "complete": True, "rows": []})
    fresh = {r["college"]: r for r in M.queue(root)[0]}["Done Read"]
    check("a fresh full read beside a never_load read is the load", fresh["state"] == "load" and "24" in fresh["why"],
          fresh)

    # The reindex resolves once the index reads the census's report.
    write(root, "course_outline_index/index_6.json", {
        "url": "https://cqs.curriqunet.com/", "coverage": {"cq_swap": {"courses": 20, "with_outline": 20}},
        "report_titles": [{"id": 4, "title": "All Fields", "comparison": False, "read": True, "public": True}]})
    swap = {r["college"]: r for r in M.queue(root)[0]}["Cq Swap"]
    check("the newest index on the census's report moves the college to its trial",
          swap["state"] == "trial" and swap["trigger"][1][0].endswith("/course_outline_index/index_6.json")
          and swap["trigger"][1][1:] == ["slugs=cq_swap", "trial=12"],
          swap)

# PR 20 (S763; Sam, 2026-12-02: no rule may leave a source silent or on hold): a loaded college with a gap keeps its
# reread offer. When its newest healthy reread found no (course, kind) its earlier reads lacked, read per college from
# named_by and each read's stored summary, it ranks behind the gap colleges whose last reread found something, with
# the reason on its row; three such rereads ask for a source hunt; a read fault is said and never ranked lower.
def reread(root, run, at, rows, slug="loaded", pages=3, not_200=0, loaded=True):
    write(root, "course_outcomes/cccd/read_%d_p1of1.json" % run, {
        "run": str(run), "slugs": slug, "part": 1, "of": 1, "complete": True, "at": at,
        "summary": {"read": pages, "status_not_200": not_200, "shapes": {}, "outcomes": 0}, "rows": rows})
    if loaded:
        write(root, "receipts/course_outcomes_cccd_9%d.json" % run, {
            "host": "cccd", "load_run": "9%d" % run, "reads": ["kb/course_outcomes/cccd/read_%d_p1of1.json" % run],
            "posted": len(rows), "inserted": 0, "kept": len(rows), "skipped": 0,
            "inserted_keys": [{"id": run, "college": "Loaded", "course_code": "ABC 1"}]})


def slo(code, named_by=None, objectives=False):
    r = {"code": code, "outcomes": ["x"]}
    if objectives:
        r["objectives"] = ["y"]
    if named_by:
        r["named_by"] = named_by
    return r


def loaded_row(root):
    return {r["college"]: r for r in M.queue(root)[0]}["Loaded"]


with tempfile.TemporaryDirectory() as root:
    fixture(root)
    live(root, {"loaded": (5, 2, 0)})
    once = loaded_row(root)
    check("(PR 20) a gap college with one read is offered its reread, no note", once["state"] == "gap" and once["trigger"]
          and not once.get("nothing_new"), once)
    reread(root, 31, "2026-11-01T00:00:00Z", [slo("ABC 1"), slo("ABC 2")])
    reread(root, 32, "2026-11-14T00:00:00Z", [slo("ABC-1"), slo("abc 2"), {"code": "ABC 9", "outcomes": []}])
    z = loaded_row(root)
    check("(PR 20) a reread that found nothing new keeps its offer: never held, no date",
          z["state"] == "gap" and z["trigger"] and z.get("nothing_new") is True and "found nothing new" in z["why"]
          and "run 32" in z["why"] and "until" not in z["why"] and "load 932 kept 3 rows, inserted 0" in z["why"], z)
    check("(PR 20) codes compare on kb/course_key.py's key (ABC-1 is ABC 1; abc 2 is ABC 2)", M.reread_gains(root)["loaded"]["reads"][-1]["new"] == 0)
    check("(PR 20) a zero-read college is still picked when nothing ranks ahead of it", M.todo([dict(z)])[0]["college"] == "Loaded")
    check("(PR 20) a college whose last read errored stays first, ahead of a zero-read college with a larger gap",
          M.todo([dict(z, gap=500), {"college": "E", "slug": "e", "state": "gap", "gap": 1, "trigger": ("read",),
                                       "nothing_new": False}])[0]["college"] == "E")
    write(root, "cor_routes.json", {"groups": [{"id": "e", "colleges": [{"college": "Loaded", "on": "2026-11-28"}]}]})
    rz = loaded_row(root)
    check("(PR 20) a route recorded after the newest read resets its rank", not rz.get("nothing_new")
          and "resets its rank" in rz["why"] and "2026-11-28" in rz["why"], rz["why"])
    os.remove(os.path.join(root, "cor_routes.json"))
    reread(root, 40, "2026-11-15T00:00:00Z", [slo("ABC 1"), slo("ABC 2")], loaded=False)
    check("(PR 20) a zero read no receipt loaded is not confirmed: no note, normal rank",
          M.reread_gains(root)["loaded"]["zero_streak"] == 0 and not loaded_row(root).get("nothing_new"))
    os.remove(os.path.join(root, "course_outcomes/cccd/read_40_p1of1.json"))
    check("(PR 20) it ranks behind a gap college whose last reread found something, and ahead of one with no offer",
          M.todo([dict(z), {"college": "B", "slug": "b", "state": "gap", "gap": 1, "trigger": ("read",)},
                  {"college": "C", "slug": "c", "state": "gap", "gap": 99, "trigger": None}])[0]["college"] == "B"
          and [r["college"] for r in M.todo([dict(z), {"college": "C", "slug": "c", "state": "gap", "gap": 99, "trigger": None}])]
          == ["Loaded", "C"])
    reread(root, 33, "2026-11-20T00:00:00Z", [slo("ABC 1", objectives=True), slo("ABC 2")])
    k = loaded_row(root)
    check("(PR 20) a new kind (objectives) is something new", not k.get("nothing_new") and "found nothing new" not in k["why"], k)
    reread(root, 34, "2026-11-21T00:00:00Z", [slo("ABC 1", objectives=True)])
    reread(root, 35, "2026-11-22T00:00:00Z", [slo("ABC 2")])
    reread(root, 36, "2026-11-23T00:00:00Z", [slo("ABC 1")])
    h = loaded_row(root)
    check("(PR 20) three rereads in a row that found nothing new ask for a source hunt, still offered",
          h["trigger"] and h.get("hunt") is True and "a source hunt is due (3 rereads" in h["why"], h["why"])
    reread(root, 37, "2026-11-24T00:00:00Z", [slo("ABC 1")], not_200=4)
    f = loaded_row(root)
    check("(PR 20) a read with pages not HTTP 200 is a read fault, said, and never ranked lower",
          f["trigger"] and not f.get("nothing_new") and "read fault, 4 pages not HTTP 200" in f["why"], f["why"])
    reread(root, 38, "2026-11-25T00:00:00Z", [], pages=3)
    e = loaded_row(root)
    check("(PR 20) a read that parsed nothing is a read fault, not nothing new",
          not e.get("nothing_new") and "no SLO or objective parsed" in e["why"], e["why"])
    write(root, "course_outcomes/cccd/read_39_p1of2.json", {"run": "39", "slugs": "loaded", "part": 1, "of": 2,
                                                            "complete": True, "at": "2026-11-26T00:00:00Z", "rows": []})
    check("(PR 20) a partial read is not a reread", M.reread_gains(root)["loaded"]["reads"][-1]["run"] == "38")

# A district read counts each college's own rows (named_by), never the union.
with tempfile.TemporaryDirectory() as root:
    fixture(root)
    reread(root, 41, "2026-11-01T00:00:00Z", [slo("ABC 1", ["loaded", "other"]), slo("ABC 2", ["other"])], slug="loaded,other")
    reread(root, 42, "2026-11-14T00:00:00Z", [slo("ABC 1", ["loaded", "other"]), slo("ABC 3", ["other"])], slug="loaded,other")
    g = M.reread_gains(root)
    check("(PR 20) per college: the district reread found nothing new for one and a course for the other",
          g["loaded"]["reads"][-1]["new"] == 0 and g["loaded"]["reads"][-1]["found"] == 1
          and g["other"]["reads"][-1]["new"] == 1, g)


# S763 (Sam, 2026-12-02; COBIx on #4074): a trial whose pages mostly refuse (Long Beach City's WAF challenge, HTTP 202)
# is a hunt row, offered again each night at the back of the line; it never asks for a queue.json verdict.
with tempfile.TemporaryDirectory() as root:
    fixture(root)
    write(root, "course_outcomes/trial_12/read.json", {"run": "12", "index": "catalog:elnone", "slugs": "elnone",
          "complete": True, "at": "2026-12-02T12:55:00Z", "rows": [{"status": 202, "shape": None}] * 9 + [{"status": 200, "shape": "none"}] * 3})
    rows77 = M.queue(root)[0]
    w = {r["college"]: r for r in rows77}["Elnone"]
    check("(S763) a trial whose pages mostly refuse is a hunt row with its status counts, offered again, never a verdict ask",
          w.get("hunt") is True and w.get("trigger") and "9 of 12 pages did not answer HTTP 200" in w["why"]
          and "HTTP 202: 9" in w["why"] and "queue.json" not in w["why"] and w.get("trial_at") == "2026-12-02", w)
    order = [r["college"] for r in M.todo(rows77)]
    check("(S763) the blocked trial sits at the back of the line, behind every gap reread", order[-1] == "Elnone", order)
    write(root, "course_outcomes/trial_12/read.json", {"run": "12", "index": "catalog:elnone", "slugs": "elnone",
          "complete": True, "rows": [{"status": 200, "shape": "none"}] * 12})
    n = {r["college"]: r for r in M.queue(root)[0]}["Elnone"]
    check("(S763) a trial whose pages answer and print nothing still asks for a verdict", not n.get("hunt") and "record a verdict" in n["why"], n)


# A narrow recheck census never hides the wide census before it (S685: S683's 6-row recheck
# hid the 118-row census, and 75 colleges fell to "the census has no row for it").
with tempfile.TemporaryDirectory() as root:
    names = ["Old Only", "Both", "Neither"]
    write(root, "exhibits_adoption.json", {"colleges": names, "credentials": {
        "Cred %d" % k: {"a": {str(i): [1.0, []] for i in range(3) if k < 3 - i}} for k in range(3)}})
    college(root, "old_only", "Old Only", "https://ool.example.edu/", codes(10))
    college(root, "both", "Both", "https://bth.example.edu/", codes(10))
    college(root, "neither", "Neither", "https://nei.example.edu/", codes(10))
    public = {"cor_system": "curriqunet", "cor_access": "public", "cor_outline": "list_only"}
    write(root, "course_outline_census/census_100.json", {"rows": [
        dict(public, college="Old Only", cor_url="https://ool.curriqunet.com/"),
        dict(public, college="Both", cor_url="https://bth.curriqunet.com/")]})
    write(root, "course_outline_census/census_200.json", {"rows": [
        {"college": "Both", "cor_system": "none_found", "cor_access": "not_found", "cor_outline": "none_found"}]})
    rows, census_file = M.queue(root)
    by = {r["college"]: r for r in rows}
    check("a college only in the older census is routed from its row",
          by["Old Only"]["state"] == "index" and "index=https://ool.curriqunet.com/" in by["Old Only"]["trigger"][1],
          by["Old Only"])
    check("a college in both censuses takes the newer row",
          by["Both"]["state"] == "skip" and by["Both"]["why"] == "the census found no course outline system", by["Both"])
    check("the no-census-row skips are the colleges in neither census",
          [r["college"] for r in rows if r["why"] == "the census has no row for it"] == ["Neither"], rows)
    check("the census named is the newest file", census_file.endswith("census_200.json"), census_file)

# S847n: a receipt names a college for misfiled rows alone (Glendale's read filed one course under Pasadena City, which
# has no source; the queue then read Pasadena City as loaded and its outline_source hunt row left the list).
with tempfile.TemporaryDirectory() as root:
    write(root, "course_outcomes/elumen_t/read_7_p1of1.json", {"rows": [
        {"college": "Tenant", "code": "ABC 1", "flags": []},
        {"college": "Other", "code": "XYZ 9", "flags": ["tenant_college_differs"]},
        {"college": "Third", "code": "QRS 2", "flags": ["control_number_conflict"]},
        {"college": "Fourth", "code": "DEF 3", "flags": ["no_code_match"]}]})
    write(root, "receipts/course_outcomes_elumen_t_7.json", {"host": "elumen_t", "reads": ["kb/course_outcomes/elumen_t/read_7_p1of1.json"],
          "inserted_keys": [{"college": "Tenant", "course_code": "ABC 1"}, {"college": "Other", "course_code": "XYZ 9"},
                            {"college": "Third", "course_code": "QRS 2"}, {"college": "Fourth", "course_code": "DEF 3"}]})
    write(root, "receipts/course_outcomes_gone_8.json", {"host": "gone", "reads": ["kb/course_outcomes/gone/read_8.json"],
          "inserted_keys": [{"college": "A", "course_code": "A 1"}, {"college": "B", "course_code": "B 1"}]})
    names, hosts = M.loaded(root)
    check("⭐ GUARD (S847n): a college a receipt names for misfiled rows alone is not loaded; a row with another flag counts",
          {"Tenant", "Fourth"} <= names and "Other" not in names and "Third" not in names, sorted(names))
    check("(S847n) a receipt whose read file is not on disk still names its colleges, and the host is proved either way",
          {"A", "B"} <= names and {"elumen_t", "gone"} <= hosts, (sorted(names), sorted(hosts)))
    write(root, "receipts/course_outcomes_own_9.json", {"host": "own", "inserted_keys": [{"college": "Other", "course_code": "XYZ 1"}]})
    check("(S847n) the college's own receipt names it", "Other" in M.loaded(root)[0])

# --college prints one college's block; an unknown slug fails.
import contextlib  # noqa: E402
import io  # noqa: E402
# The repo's own queue opens every filed read, so it is built once here and each check below asks that one answer.
REPO, _queue = M.queue(), M.queue
M.queue = lambda *a, **k: _queue(*a, **k) if a or k else REPO
buf = io.StringIO()
with contextlib.redirect_stdout(buf):
    code = M.main(["--college", "golden_west"])
check("--college prints that college's state", code == 0 and "(golden_west)" in buf.getvalue()
      and "state: " in buf.getvalue(), buf.getvalue())
with contextlib.redirect_stdout(io.StringIO()):
    code = M.main(["--college", "no_such_college"])
check("--college with an unknown slug exits 1", code == 1)
first = [r for r in M.queue()[0] if r["state"] in M.ACTIONS][:1]
if first:
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        M.main(["--next", "--skip", first[0]["slug"]])
    check("--skip passes over a college with an open PR", "(%s)" % first[0]["slug"] not in buf.getvalue(), buf.getvalue())

# The committed ledger and the live queue.
ledger = M.ledger()
for slug, v in ledger.items():
    check("queue.json %s names a harvest folder" % slug,
          os.path.isdir(os.path.join(ROOT, "kb", "program_requirements_college", slug)))
    check("queue.json %s has a known state and its reason" % slug,
          v.get("state") in M.VERDICTS and all(v.get(k) for k in ("on", "by", "why", "source")), v)
void = M.never_load()
check("GUARD: Feather River's read 44535960153 never loads, its reason named, and the queue never names it (S689)",
      "44535960153" in void and all(void.values())
      and "44535960153" not in (M.filed()[0].get("feather_river") or {}), sorted(void))
# S854 (handoff 854, item 4; hunt-courses-census-outline-verdict-withholds-reread-s852): on an indexed host the queue
# counts a new-only reread by the reader's own rule before it offers one. The failures this guards: a reread with
# nothing to ask leading the line (Palomar, the night after its last 10 courses were read); a college with SLOs loaded
# from a host getting no reread because the census's sampled outlines printed no SLO heading (ten colleges, 779
# courses); a college hidden because its host's newest index names another college (Saddleback, Santa Ana); and a
# reread offered where the outline prints no SLOs (Butte, the San Diego colleges).
def indexed(root, slug, name, host, held, index_at, read_at, run, outline="outline_with_slos", n=6, client=None):
    """A loaded college on host.curriqunet.com: n record courses, an index holding all n, a complete read that printed
    SLOs for the first `held`, a load receipt and a live gap of n - held."""
    college(root, slug, name, "https://%s.example.edu/" % host, codes(n, subj=chr(64 + run // 100) * 3))   # a subject of its own: two colleges share host sh
    keys = sorted(M._record_codes(root)([slug])[slug])
    write(root, "course_outline_index/index_%d.json" % run, {
        "run": str(run), "at": index_at, "url": "https://%s.curriqunet.com/" % host, "report_title": "^Course Outline$",
        "status_keep": "Active", "client": client, "coverage": {slug: {"courses": n, "with_outline": n}},
        "report_titles": [{"id": 7, "title": "Course Outline", "comparison": False, "read": True, "public": True}],
        "index": {k: [{"course_id": i, "title": k, "reports": ["https://%s.curriqunet.com/r/%d?reportId=7" % (host, i)]}]
                  for i, k in enumerate(keys, 1)}})
    write(root, "course_outcomes/%s/read_%d_p1of1.json" % (host, run + 1), {
        "run": str(run + 1), "slugs": slug, "part": 1, "of": 1, "complete": True, "at": read_at,
        "index": "kb/course_outline_index/index_%d.json" % run, "summary": {"read": n, "status_not_200": 0},
        "rows": [{"code": k, "course_id": i, "status": 200, "named_by": [slug], "outcomes": ["x"] if i <= held else []}
                 for i, k in enumerate(keys, 1)]})
    write(root, "receipts/course_outcomes_%s_%d.json" % (host, run + 2), {
        "host": host, "load_run": str(run + 2), "reads": ["kb/course_outcomes/%s/read_%d_p1of1.json" % (host, run + 1)],
        "posted": held, "inserted": held, "kept": 0, "skipped": 0,
        "inserted_keys": [{"id": run, "college": name, "course_code": keys[0]}]})
    return {"college": name, "cor_system": "curriqunet", "cor_access": "public", "cor_outline": outline,
            "cor_url": "https://%s.curriqunet.com/" % host}


with tempfile.TemporaryDirectory() as root:
    names = ["Set Aside", "Stale", "Fresh", "Few", "Shared One", "Shared Two"]
    write(root, "exhibits_adoption.json", {"colleges": names, "credentials": {
        "Cred %d" % k: {"a": {str(i): [1.0, []] for i in range(6) if k < 6 - i}} for k in range(6)}})
    cen = [indexed(root, "set_aside", "Set Aside", "sa", 4, "2026-11-01T00:00:00Z", "2026-11-02T00:00:00Z", 100, outline="outline"),
           indexed(root, "stale", "Stale", "st", 6, "2026-11-01T00:00:00Z", "2026-11-02T00:00:00Z", 200, client="^Stale$"),
           indexed(root, "fresh", "Fresh", "fr", 6, "2026-11-05T00:00:00Z", "2026-11-02T00:00:00Z", 300),
           indexed(root, "few", "Few", "fw", 1, "2026-11-01T00:00:00Z", "2026-11-02T00:00:00Z", 400, outline="outline"),
           indexed(root, "shared_one", "Shared One", "sh", 5, "2026-11-01T00:00:00Z", "2026-11-02T00:00:00Z", 500),
           indexed(root, "shared_two", "Shared Two", "sh", 3, "2026-11-03T00:00:00Z", "2026-11-04T00:00:00Z", 600)]
    write(root, "course_outline_census/census_1.json", {"rows": cen})
    live(root, {"set_aside": (6, 4, 0), "stale": (9, 6, 0), "fresh": (9, 6, 0), "few": (6, 1, 0),
                "shared_one": (6, 5, 0), "shared_two": (6, 3, 0)})
    q, _ = M.queue(root)
    by = {r["college"]: r for r in q}
    kbdir = os.path.basename(root)   # the queue names an index from the folder above its root (kb/ in the repo)
    sa = by["Set Aside"]
    check("(S854) a census verdict of no SLO heading does not withhold a reread where the college's own filed read "
          "holds SLOs from the host: it is offered, for the courses the reads lack",
          sa["state"] == "gap" and sa.get("asks") == 2 and sa["trigger"] == ("kb/course_outcomes/.run", [
              "index=%s/course_outline_index/index_100.json" % kbdir, "slugs=set_aside", "parts=1", "new_only=1"])
          and "outrank the census" in sa["why"] and "printed no SLO heading" in sa["why"], sa)
    stl = by["Stale"]
    check("(S854) a reread that would ask for 0 courses is not offered: a fresh index is, built as the filed one was",
          stl.get("prep") is True and stl["trigger"] == ("kb/course_outline_index/.run", [
              "run=<today's date>", "discover=", "index=https://st.curriqunet.com/", "slugs=stale",
              "report=^Course Outline$", "client=^Stale$"]) and "ask for 0 courses" in stl["why"], stl)
    fr = by["Fresh"]
    check("(S854) an index newer than the newest read that names nothing new offers neither run, and says so",
          fr["trigger"] is None and not fr.get("prep") and "no reread to offer" in fr["why"]
          and "newer than the newest read" in fr["why"], fr)
    fw = by["Few"]
    check("(S854) under half the courses with SLOs from the host: the census stands, no reread, the counts said",
          fw["trigger"] is None and "no reread to offer" in fw["why"] and "hold SLOs for 1" in fw["why"]
          and "under half" in fw["why"] and "printed no SLO heading" in fw["why"], fw)
    check("(S854) two colleges indexed apart on one host each keep their own index",
          by["Shared One"]["trigger"] and "index=%s/course_outline_index/index_500.json" % kbdir in by["Shared One"]["trigger"][1]
          and by["Shared Two"]["trigger"] and "index=%s/course_outline_index/index_600.json" % kbdir in by["Shared Two"]["trigger"][1],
          (by["Shared One"], by["Shared Two"]))
    check("(S854) a fresh index ranks by the record courses its filed index holds no outline for, never the live gap",
          stl.get("index_lacks") == 0 and [r["college"] for r in M.todo([
              dict(stl, college="Big Gap", gap=300, index_lacks=5), dict(stl, college="Lacks More", gap=20, index_lacks=90),
              dict(sa, college="Reread", asks=1)])] == ["Reread", "Lacks More", "Big Gap"], stl)
    order = [r["college"] for r in M.todo(q)]
    check("(S854) rereads rank by the courses they ask for, a fresh index after them, no offer last (largest gap first)",
          order == ["Shared Two", "Set Aside", "Shared One", "Stale", "Few", "Fresh"], order)
    check("(S854) the count is the reader's own: asked plus held is the wanted courses",
          M.reread_asks(root)("shared_two", "%s/course_outline_index/index_600.json" % kbdir) == {"wanted": 6, "held": 3, "asks": 3, "folder": "sh", "opened": {}, "aside": 0, "aside_runs": {}})

# S881 (hunt-courses-census-outline-verdict-withholds-reread-s852): the census opens one outline of a host. Where that page
# printed no SLO heading, five loaded colleges read "no reread to offer" for 524 courses. The failures this guards: one
# page closing a host whose other outlines nobody opened; a reread offered there with no index or no trial first; a read
# under an outside reader's folder not counted for the host it asked; a trial of another host taken for this one's.
def sampled(root, slug, name, host, run, index=True, trial=None, folder=None, asked=None, held=4, n=6):
    """A loaded college with n - held courses left, whose census page at host.curriqunet.com printed no SLO heading.
    Its own read is filed under folder and asked another site (asked), as Fresno City's class syllabi are."""
    row = indexed(root, slug, name, host, held, "2026-11-01T00:00:00Z", "2026-11-02T00:00:00Z", run, outline="outline", n=n)
    read = os.path.join(root, "course_outcomes", host, "read_%d_p1of1.json" % (run + 1))
    d = json.load(open(read))
    os.remove(read)
    d["host"] = asked or "https://%s.example.com/" % host
    write(root, "course_outcomes/%s/read_%d_p1of1.json" % (folder or host + "_syllabus", run + 1), d)
    if not index:
        os.remove(os.path.join(root, "course_outline_index", "index_%d.json" % run))
    for k, (site, shapes) in enumerate(trial or [], 3):
        write(root, "course_outcomes/trial_%d/read.json" % (run + k), {
            "run": str(run + k), "index": "kb/course_outline_index/index_%d.json" % run, "slugs": slug, "complete": True,
            "host": site, "rows": [{"status": 200, "shape": x} for x in shapes]})
    return row


with tempfile.TemporaryDirectory() as root:
    names = ["Unlisted", "Listed", "Tried", "Few Printed", "Dropped", "Other Trial"]
    write(root, "exhibits_adoption.json", {"colleges": names, "credentials": {
        "Cred %d" % k: {"a": {str(i): [1.0, []] for i in range(6) if k < 6 - i}} for k in range(6)}})
    site = "https://%s.curriqunet.com/"
    cen = [sampled(root, "unlisted", "Unlisted", "ul", 1100, index=False),
           sampled(root, "listed", "Listed", "li", 1200),
           sampled(root, "tried", "Tried", "tr", 1300, trial=[(site % "tr", ["list"] * 10 + ["none"] * 2)]),
           sampled(root, "few_printed", "Few Printed", "fp", 1400, trial=[(site % "fp", ["list"] * 2 + ["none"] * 10)]),
           sampled(root, "dropped", "Dropped", "dr", 1500, folder="grok_dropped", asked=site % "dr"),
           sampled(root, "other_trial", "Other Trial", "ot", 1600, trial=[("https://catalog.example.edu/", ["list"] * 12)])]
    write(root, "course_outline_census/census_1.json", {"rows": cen})
    live(root, {k: (6, 4, 0) for k in ("unlisted", "listed", "tried", "few_printed", "dropped", "other_trial")})
    q, _ = M.queue(root)
    by = {r["college"]: r for r in q}
    above = os.path.basename(root)
    ul = by["Unlisted"]
    check("(S881) one page with no SLO heading, no index of the host: the index comes first, and the reread is not refused",
          ul["state"] == "gap" and ul.get("prep") is True and ul["trigger"] == ("kb/course_outline_index/.run", [
              "run=<today's date>", "discover=", "index=https://ul.curriqunet.com/", "slugs=unlisted", "report="])
          and "no reread to offer" not in ul["why"] and "printed no SLO heading" in ul["census_set_aside"], ul)
    li = by["Listed"]
    check("(S881) an index and no read of its own from that host: a trial of 12 pages, never a full read on trust",
          li.get("prep") is True and li["trigger"] == ("kb/course_outcomes/.run", [
              "index=%s/course_outline_index/index_1200.json" % above, "slugs=listed", "trial=12"])
          and "no reread to offer" not in li["why"], li)
    tr = by["Tried"]
    check("(S881) a trial that parsed SLOs opens the reread, for every course the index lists and no read of the host holds",
          tr.get("asks") == 6 and not tr.get("prep") and tr["trigger"] == ("kb/course_outcomes/.run", [
              "index=%s/course_outline_index/index_1300.json" % above, "slugs=tried", "parts=1", "new_only=1"])
          and "10 of the 12 pages" in tr["why"], tr)
    fp = by["Few Printed"]
    check("(S881) a trial that parsed few leaves the census's verdict standing, and the row says both",
          fp["trigger"] is None and "no reread to offer" in fp["why"] and "2 of the 12 pages" in fp["why"]
          and "printed no SLO heading" in fp["why"], fp)
    dr = by["Dropped"]
    check("(S881) a read under an outside reader's folder counts for the host it asked: the reread asks for what it lacks",
          dr.get("asks") == 2 and dr["trigger"][1][-1] == "new_only=1" and "outrank the census" in dr["why"], dr)
    ot = by["Other Trial"]
    check("(S881) a trial of another site is not this host's trial",
          ot.get("prep") is True and ot["trigger"][1][-1] == "trial=12", ot)
    check("(S881) the steps rank as the night's preparation run, behind the rereads",
          [bool(r.get("prep")) for r in M.todo(q) if r["trigger"]] == [False, False, True, True, True],
          [(r["college"], r.get("prep")) for r in M.todo(q)])
    check("(S881) only a public curriQunet or CurricUNET page is set aside; a sign-in, a refusal or another system stays",
          M.sampled_host(cen[0]) == "ul.curriqunet.com"
          and not any(M.sampled_host(dict(cen[0], **c)) for c in (
              {"cor_access": "sign_in"}, {"cor_outline": "refused"}, {"cor_outline": "outline_with_slos"},
              {"cor_url": "https://north.elumenapp.com/catalog"})) and M.sampled_host(None) is None)

# S855 (handoff 855, item 4; hunt-courses-elumen-guest-colleges-new-only-reread-asks-whole-catalog-s854): the queue
# counts a catalog-route reread by the reader's own rule, in place of the live gap. The failures this guards: a reread
# ranked by a gap it does not ask for (Diablo Valley: gap 102, 39 to ask); a catalog reread offered to a college whose
# SLOs an eLumen guest read loaded, which would ask for its whole catalog (De Anza: 1,346 pages against a gap of 60);
# and a reread with nothing to ask offered at all.
def catalog_loaded(root, slug, name, host, held, folder=None, n=6, run=700, guest=False):
    """A loaded college on an eLumen catalog (host.elumenapp.com): n record courses, one complete read that printed
    SLOs for the first `held`, filed under the catalog host's folder or, for a guest read, under elumen_<tenant>."""
    college(root, slug, name, "https://%s.elumenapp.com/catalog/x" % host, codes(n), elumen="x")
    head = {"road": "elumen_guest"} if guest else {"index": "catalog:" + slug}
    write(root, "course_outcomes/%s/read_%d_p1of1.json" % (folder or host, run), {
        **head, "run": str(run), "slugs": slug, "part": 1, "of": 1, "complete": True, "at": "2026-11-02T00:00:00Z",
        "summary": {"read": n, "status_not_200": 0},
        "rows": [{"code": k, "course_id": "uuid-%d" % i if guest else None, "status": 200, "named_by": [slug],
                  "outcomes": ["x"] if i <= held else []} for i, k in enumerate(codes(n), 1)]})
    write(root, "receipts/course_outcomes_%s_%d.json" % (folder or host, run + 1), {
        "host": folder or host, "load_run": str(run + 1), "posted": held, "inserted": held, "kept": 0, "skipped": 0,
        "reads": ["kb/course_outcomes/%s/read_%d_p1of1.json" % (folder or host, run)],
        "inserted_keys": [{"id": run, "college": name, "course_code": "ABC 1"}]})


with tempfile.TemporaryDirectory() as root:
    names = ["Counted", "All Held", "Guest", "Big Gap"]
    write(root, "exhibits_adoption.json", {"colleges": names, "credentials": {
        "Cred %d" % k: {"a": {str(i): [1.0, []] for i in range(4) if k < 4 - i}} for k in range(4)}})
    catalog_loaded(root, "counted", "Counted", "cnt", 4, run=700)
    catalog_loaded(root, "all_held", "All Held", "alh", 6, run=710)
    catalog_loaded(root, "guest", "Guest", "gst", 5, folder="elumen_gst", run=720, guest=True)
    catalog_loaded(root, "big_gap", "Big Gap", "big", 5, run=730)
    write(root, "course_outline_census/census_1.json", {"rows": []})
    write(root, "course_outcomes/queue.json", {"colleges": {
        "guest": {"state": "none", "on": "2026-11-10", "by": "S0", "source": "trial 1", "why": "the catalog prints none"}}})
    # The live gap disagrees with what a reread asks: Counted's gap is 3 and it asks 2; Big Gap's is 40 and it asks 1.
    live(root, {"counted": (9, 6, 0), "all_held": (8, 6, 0), "guest": (9, 5, 0), "big_gap": (50, 10, 0)})
    q, _ = M.queue(root)
    by = {r["college"]: r for r in q}
    c = by["Counted"]
    check("(S855) a catalog-route reread is counted by the reader's rule, never the live gap",
          c["state"] == "gap" and c["gap"] == 3 and c.get("asks") == 2
          and c["trigger"] == ("kb/course_outcomes/.run", ["catalog=counted", "parts=1", "new_only=1"])
          and "asks for 2 courses" in c["why"] and "course_outcomes/cnt hold SLOs for 4" in c["why"], c)
    check("(S855) the catalog count is the reader's own: catalog_index, wanted_courses, filed_with_outcomes, new_only",
          M.reread_asks(root)("counted") == {"wanted": 6, "held": 4, "asks": 2, "folder": "cnt", "opened": {},
                                             "aside": 0, "aside_runs": {}})
    ah = by["All Held"]
    check("(S855) a catalog reread that would ask for 0 courses is not offered, and the row says the counts",
          ah["state"] == "gap" and ah["trigger"] is None and "would ask for 0 courses" in ah["why"]
          and "hold SLOs for 6" in ah["why"], ah)
    g = by["Guest"]
    check("(S855) a college an eLumen guest read loaded is offered no catalog reread: the row names the guest read, "
          "the tenant a full guest read takes and the catalog's recorded verdict",
          g["state"] == "gap" and g["trigger"] is None and g.get("guest") == "gst" and "asks" not in g
          and "guest read 720" in g["why"] and "elumen_gst" in g["why"] and "all 6 record courses" in g["why"]
          and "full guest read of tenant gst" in g["why"] and "verdict is none (S0, 2026-11-10)" in g["why"], g)
    check("(S855) a guest folder beside a catalog read does not hide the catalog reread",
          M.guest_read({"1": {"of": 1, "complete": {1}, "folder": "elumen_x"}, "2": {"of": 1, "complete": {1}, "folder": "x"}}) is None
          and M.guest_read({"1": {"of": 2, "complete": {1}, "folder": "elumen_x"}}) is None
          and M.guest_read({"9": {"of": 1, "complete": {1}, "folder": "elumen_x"}, "10": {"of": 1, "complete": {1}, "folder": "elumen_x"}}) == ("10", "elumen_x"))
    order = [r["college"] for r in M.todo(q)]
    check("(S855) catalog rereads rank by the courses they ask for (2 before 1, whatever the gap), no offer last",
          order[:2] == ["Counted", "Big Gap"] and set(order[2:]) == {"All Held", "Guest"}, order)
    # A count that fails is said on the row, and the reread keeps its offer on the live gap.
    real = M.reread_asks

    def broken(root):
        def asks(slug, index_rel=None):
            raise SystemExit("%s: the capture names no eLumen catalog" % slug)
        return asks
    M.reread_asks = broken
    bg = {r["college"]: r for r in M.queue(root)[0]}["Big Gap"]
    M.reread_asks = real
    check("(S855) a reread that cannot be counted says so and keeps its offer on the live gap",
          bg["trigger"] and bg.get("asks") == 40 and "could not be counted (big_gap: the capture names no eLumen catalog)" in bg["why"], bg)

# S880 (2026-12-29): a later read can hold SLOs the first read missed, and a load of it with kind=objective holds them
# back. The queue read the filed SLOs as held, so it offered no reread for them and named no load: 400 courses at San
# Diego City, Mesa, Miramar and Las Positas stood without SLOs for six weeks. It now offers that load before any read.
with tempfile.TemporaryDirectory() as root:
    names = ["Waiting", "Reread"]
    write(root, "exhibits_adoption.json", {"colleges": names, "credentials": {
        "Cred %d" % k: {"a": {str(i): [1.0, []] for i in range(2) if k < 2 - i}} for k in range(2)}})
    catalog_loaded(root, "waiting", "Waiting", "wtg", 2, run=740)
    catalog_loaded(root, "reread", "Reread", "rrd", 1, run=750)
    write(root, "course_outline_census/census_1.json", {"rows": []})
    fp = lambda items: hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()   # the loader's fingerprint

    def filed_row(code, slos, objectives):
        return {"code": code, "course_id": None, "status": 200, "named_by": ["waiting"], "report": "https://w/" + code,
                "shape": "paragraph" if slos else "none", "heading": "SLOs", "outcomes": slos, "fingerprint": fp(slos),
                "objectives": objectives, "objectives_fingerprint": fp(objectives)}
    # The first read printed SLOs for ABC 1 and ABC 2; the later one, whole, for ABC 1 to ABC 4 with objectives.
    write(root, "course_outcomes/wtg/read_745_p1of1.json", {
        "index": "catalog:waiting", "run": "745", "slugs": "waiting", "part": 1, "of": 1, "complete": True, "at": "2026-11-14T00:00:00Z",
        "collects": ["slo", "objective"], "summary": {"read": 6, "status_not_200": 0},
        "rows": [filed_row(k, ["Outcome of %s." % k] if i <= 4 else [], ["Objective of %s." % k]) for i, k in enumerate(codes(6), 1)]})

    def receipt(run, kind, held, inserted):
        write(root, "receipts/course_outcomes_wtg_%s.json" % run, {
            "host": "wtg", "load_run": run, "kind": kind, "held_back": held, "posted": len(inserted), "inserted": len(inserted),
            "kept": 0, "skipped": 0, "reads": ["kb/course_outcomes/wtg/read_745_p1of1.json"],
            "inserted_keys": [{"id": i, "kind": k, "college": "Waiting", "course_code": c} for i, (c, k) in enumerate(inserted, 1)]})
    write(root, "receipts/course_outcomes_wtg_741.json", {
        "host": "wtg", "load_run": "741", "kind": "all", "held_back": 0, "posted": 2, "inserted": 2, "kept": 0, "skipped": 0,
        "reads": ["kb/course_outcomes/wtg/read_740_p1of1.json"],
        "inserted_keys": [{"id": i, "kind": "slo", "college": "Waiting", "course_code": c} for i, c in enumerate(codes(2), 1)]})
    receipt("746", "objective", 4, [(c, "objective") for c in codes(6)])
    live(root, {"waiting": (6, 2, 6), "reread": (60, 1, 0)})
    w = {r["college"]: r for r in M.queue(root)[0]}["Waiting"]
    check("(S880) an earlier read missed two courses and the later one was loaded with kind=objective: the queue offers "
          "the load of their SLOs, by name, and no page read",
          w.get("load_first") == 2 and w["trigger"] == ("kb/course_outcomes/.load", ["host=wtg", "kind=slo", "slugs=waiting"])
          and "read 745 holds SLOs for 2 courses no load has posted (load 746 took its objectives alone): ABC 3, ABC 4" in w["why"]
          and "asks for 2 courses" in w["why"], w)
    order = [r["college"] for r in M.todo(M.queue(root)[0])]
    check("(S880) that load ranks before every reread, however many courses the reread asks for", order == ["Waiting", "Reread"], order)
    receipt("747", "slo", 6, [("ABC 3", "slo"), ("ABC 4", "slo")])
    w = {r["college"]: r for r in M.queue(root)[0]}["Waiting"]
    check("(S880) once a receipt posts them the load is offered no more and the reread's offer stands",
          "load_first" not in w and w["trigger"] and w["trigger"][0] == "kb/course_outcomes/.run" and w.get("asks") == 2, w)

# S880: a district outline prints each college's SLOs in a group of its own, and the row itself files none.
with tempfile.TemporaryDirectory() as root:
    write(root, "exhibits_adoption.json", {"colleges": ["San Diego City College", "San Diego Mesa College"], "credentials": {
        "Cred %d" % k: {"a": {str(i): [1.0, []] for i in range(2) if k < 2 - i}} for k in range(2)}})
    two = ["san_diego_city", "san_diego_mesa"]
    for slug, name in zip(two, ("San Diego City College", "San Diego Mesa College")):
        college(root, slug, name, "https://%s.example.edu/" % slug, codes(6))
    keys = sorted(M._record_codes(root)(two)["san_diego_city"])
    write(root, "course_outline_index/index_800.json", {
        "run": "800", "at": "2026-10-13T00:00:00Z", "url": "https://sdccd.curriqunet.com/", "report_title": "^All Fields$",
        "status_keep": "Active", "client": None, "coverage": {s: {"courses": 6, "with_outline": 6} for s in two},
        "report_titles": [{"id": 4, "title": "All Fields", "comparison": False, "read": True, "public": True}],
        "index": {k: [{"course_id": i, "title": k, "reports": ["https://sdccd.curriqunet.com/r/%d?reportId=4" % i]}] for i, k in enumerate(keys, 1)}})
    # City's group prints SLOs on 4 of the 6 outlines and Mesa's on 1.
    group = lambda i: [{"group": t, "outcomes": ["x"]} for t, last in (("City", 4), ("Mesa", 1)) if i <= last]
    write(root, "course_outcomes/sdccd/read_801_p1of1.json", {
        "run": "801", "slugs": ",".join(two), "part": 1, "of": 1, "complete": True, "at": "2026-11-14T00:00:00Z",
        "index": "kb/course_outline_index/index_800.json", "summary": {"read": 6, "status_not_200": 0},
        "rows": [{"code": k, "course_id": i, "status": 200, "named_by": two, "shape": "groups", "outcomes": [], "groups": group(i)}
                 for i, k in enumerate(keys, 1)]})
    write(root, "receipts/course_outcomes_sdccd_802.json", {
        "host": "sdccd", "load_run": "802", "reads": ["kb/course_outcomes/sdccd/read_801_p1of1.json"], "posted": 5, "inserted": 5,
        "kept": 0, "skipped": 0, "inserted_keys": [{"id": i, "college": n, "course_code": keys[0]} for i, n in enumerate(
            ("San Diego City College", "San Diego Mesa College"), 1)]})
    write(root, "course_outline_census/census_1.json", {"rows": []})
    live(root, {"san_diego_city": (6, 4, 0), "san_diego_mesa": (6, 1, 0)})
    by = {r["slug"]: r for r in M.queue(root)[0]}
    c, m = by["san_diego_city"], by["san_diego_mesa"]
    check("(S880) a district read counts for each college the outlines whose own group printed its SLOs: City 4 of 6, "
          "Mesa 1 of 6, never 0 for both",
          c.get("asks") == 2 and "hold SLOs for 4" in c["why"] and m["trigger"] is None and "hold SLOs for 1, under half" in m["why"], (c, m))
    gains = M.reread_gains(root)
    check("(S880) what a read found is counted the same way", (gains["san_diego_city"]["reads"][-1]["found"],
          gains["san_diego_mesa"]["reads"][-1]["found"]) == (4, 1) and not gains["san_diego_city"]["fault"], gains)

# S881: a list two colleges share (craftonhills.curriqunet.com). An index that dropped the college each row names is never
# reread: the row offers a fresh index first. One that keeps it counts the college's own outlines alone.
with tempfile.TemporaryDirectory() as root:
    name, other = "Crafton Hills College", "San Bernardino Valley College"
    write(root, "exhibits_adoption.json", {"colleges": [name], "credentials": {"Cred 0": {"a": {"0": [1.0, []]}}}})
    cen = [indexed(root, "crafton_hills", name, "craftonhills", 4, "2026-11-19T00:00:00Z", "2026-11-19T12:00:00Z", 900)]
    write(root, "course_outline_census/census_1.json", {"rows": cen})
    live(root, {"crafton_hills": (6, 4, 0)})
    path = os.path.join(root, "course_outline_index", "index_900.json")
    ix = json.load(open(path))
    ix["rows_seen"] = {"client_labels": {name: 4101, other: 6273}}
    write(root, "course_outline_index/index_900.json", ix)
    row = M.queue(root)[0][0]
    check("(S881) GUARD: an index that does not say which college each row of a shared list is gets a fresh index, never a reread",
          row.get("prep") is True and row["trigger"][0] == "kb/course_outline_index/.run" and "slugs=crafton_hills" in row["trigger"][1]
          and M.WHOSE.FRESH in row["why"] and M.reread_asks(root)("crafton_hills", "%s/course_outline_index/index_900.json" % os.path.basename(root))["asks"] == 0, row)
    for i, rows in enumerate(ix["index"].values()):
        rows[0][M.WHOSE.KEY] = other if i == 5 else name
    write(root, "course_outline_index/index_900.json", ix)
    row = M.queue(root)[0][0]
    check("(S881) GUARD: where the index keeps the names, a reread asks for the college's own outlines alone: 1 of the 2 it lacks",
          row.get("asks") == 1 and row["trigger"][0] == "kb/course_outcomes/.run" and "new_only=1" in row["trigger"][1], row)
    ix["coverage"]["san_bernardino_valley"] = {"courses": 1, "with_outline": 1}
    write(root, "course_outline_index/index_900.json", ix)
    row, entry = M.queue(root)[0][0], M.indexes(root)["craftonhills.curriqunet.com"]["by_slug"]
    check("(S881) GUARD: one index of both colleges takes a read each, since the reader refuses the two in one",
          "slugs=crafton_hills" in row["trigger"][1] and {s: e["slugs"] for s, e in entry.items()} == {
              "crafton_hills": "crafton_hills", "san_bernardino_valley": "san_bernardino_valley"}, (row, {s: e["slugs"] for s, e in entry.items()}))

# S880: a reread whose every outline a read has opened since the index was filed keeps its offer and ranks behind one
# with an outline nobody has opened (San Diego City led the queue with 284 courses, all of them opened).
with tempfile.TemporaryDirectory() as root:
    names = {"opened": "Already Opened", "fresh": "Fresh"}
    write(root, "exhibits_adoption.json", {"colleges": list(names.values()), "credentials": {
        "Cred": {"a": {"0": [1.0, []], "1": [1.0, []]}}}})
    for slug, name in names.items():
        college(root, slug, name, "https://%s.example.edu/" % slug, codes(6))
    keys = sorted(M._record_codes(root)(["opened"])["opened"])

    def outline_index(slug, run, at):
        write(root, "course_outline_index/index_%s.json" % run, {
            "run": run, "at": at, "url": "https://%s.curriqunet.com/" % slug, "report_title": "^Course Outline$", "status_keep": "Active",
            "client": None, "coverage": {slug: {"courses": 6, "with_outline": 6}},
            "report_titles": [{"id": 4, "title": "Course Outline", "comparison": False, "read": True, "public": True}],
            "index": {k: [{"course_id": i, "title": k, "reports": ["https://%s.curriqunet.com/r/%d?reportId=4" % (slug, i)]}] for i, k in enumerate(keys, 1)}})

    def outline_read(slug, run, asked, status=200):
        """A complete read of the first `asked` outlines: SLOs on the first three, the last one answering `status`."""
        write(root, "course_outcomes/%s/read_%s_p1of1.json" % (slug, run), {
            "run": run, "slugs": slug, "part": 1, "of": 1, "complete": True, "at": "2026-11-14T00:00:00Z",
            "index": "kb/course_outline_index/index_%s.json" % run, "summary": {"read": asked, "status_not_200": int(status != 200)},
            "rows": [{"code": k, "course_id": i, "status": status if i == asked else 200, "named_by": [slug],
                      "report": "https://%s.curriqunet.com/r/%d?reportId=4" % (slug, i), "shape": "list" if i < 4 else "none",
                      "outcomes": ["x"] if i < 4 else []} for i, k in enumerate(keys[:asked], 1)]})
        write(root, "receipts/course_outcomes_%s_%s1.json" % (slug, run), {
            "host": slug, "load_run": run + "1", "reads": ["kb/course_outcomes/%s/read_%s_p1of1.json" % (slug, run)], "posted": 3,
            "inserted": 3, "kept": 0, "skipped": 0, "inserted_keys": [{"id": 1, "college": names[slug], "course_code": keys[0]}]})
    outline_index("opened", "810", "2026-10-13T00:00:00Z"); outline_read("opened", "810", 6)
    outline_index("fresh", "820", "2026-10-13T00:00:00Z"); outline_read("fresh", "820", 5)
    write(root, "course_outline_census/census_1.json", {"rows": []})
    live(root, {"opened": (6, 3, 0), "fresh": (6, 3, 0)})
    by = {r["slug"]: r for r in M.queue(root)[0]}
    o, f = by["opened"], by["fresh"]
    check("(S880) a reread that would only open outlines a read has opened keeps its offer, ranks lower and names the read",
          o["trigger"] and o.get("asks") == 3 and o.get("nothing_new") is True and "run 810: 3" in o["why"], o)
    check("(S880) one outline nobody has opened and the reread keeps its rank", f["trigger"] and f.get("asks") == 3 and not f.get("nothing_new")
          and "since the index was filed" not in f["why"], f)
    order = [r["college"] for r in M.todo(M.queue(root)[0])]
    check("(S880) so the college with an outline to open comes first", order == ["Fresh", "Already Opened"], order)
    outline_read("opened", "810", 6, status=404)
    o = {r["slug"]: r for r in M.queue(root)[0]}["opened"]
    check("(S880) an outline that answered 404 was not opened: the row names the read fault and keeps its rank",
          not o.get("nothing_new") and "read fault, 1 pages not HTTP 200" in o["why"], o)
    outline_read("opened", "810", 6); outline_index("opened", "830", "2026-12-20T00:00:00Z")
    o = {r["slug"]: r for r in M.queue(root)[0]}["opened"]
    check("(S880) a newer index starts the count again", o.get("asks") == 3 and not o.get("nothing_new"), o)

# S881: one filed index can hold several colleges' outlines (Peralta's four on lan.curriqunet.com, San Diego's three,
# Riverside's three), and the queue printed the row's own college alone. The failures this guards: a line the reader's gate
# refuses (Peralta's recall file counts the four together); parts counted for one college when the pages are three's; the
# same run offered again for a sibling while the first one's pull request is open.
def together(root, host, colleges, run, held=None, types=None):
    """Colleges whose outlines one filed index holds: slug -> (name, its record codes), in the index's own order. held: the
    codes their one complete read printed SLOs for, with its load; None for colleges nothing was read for yet. types: slug
    -> its proposal type, on a host that keeps one outline a college for a code."""
    site = "https://%s.curriqunet.com/" % host
    for slug, (name, own) in colleges.items():
        college(root, slug, name, "https://%s.example.edu/" % slug, own)
    of = M._record_codes(root)(list(colleges))
    index, read = {}, []
    for code in sorted({c for own in of.values() for c in own}):
        named = [s for s in colleges if code in of[s]]
        for who in [[s] for s in named] if types else [named]:
            n = len(read) + 1
            index.setdefault(code, []).append(dict({"course_id": n, "title": code, "reports": ["%sr/%d?reportId=7" % (site, n)]},
                                                   **({"proposal_type": types[who[0]]} if types else {})))
            read.append(dict({"code": code, "course_id": n, "status": 200, "named_by": who,
                              "outcomes": ["x"] if code in (held or ()) else []}, **({"row_college": who[0]} if types else {})))
    write(root, "course_outline_index/index_%d.json" % run, {
        "run": str(run), "at": "2026-11-01T00:00:00Z", "url": site, "report_title": "^Course Outline$", "status_keep": "Active",
        "coverage": {s: {"courses": len(of[s]), "with_outline": len(of[s])} for s in colleges},
        "report_titles": [{"id": 7, "title": "Course Outline", "comparison": False, "read": True, "public": True}], "index": index})
    if held is not None:
        write(root, "course_outcomes/%s/read_%d_p1of1.json" % (host, run + 1), {
            "run": str(run + 1), "slugs": ",".join(colleges), "part": 1, "of": 1, "complete": True, "at": "2026-11-02T00:00:00Z",
            "index": "kb/course_outline_index/index_%d.json" % run, "summary": {"read": len(read), "status_not_200": 0}, "rows": read})
        write(root, "receipts/course_outcomes_%s_%d.json" % (host, run + 2), {
            "host": host, "load_run": str(run + 2), "reads": ["kb/course_outcomes/%s/read_%d_p1of1.json" % (host, run + 1)],
            "inserted_keys": [{"id": run + i, "college": name, "course_code": of[slug][0]}
                              for i, (slug, (name, _)) in enumerate(colleges.items())]})
    return [{"college": name, "cor_system": "curriqunet", "cor_access": "public", "cor_outline": "outline_with_slos", "cor_url": site}
            for name, _ in colleges.values()]


with tempfile.TemporaryDirectory() as root:
    above, was, M.PAGES_PER_PART = os.path.basename(root), M.PAGES_PER_PART, 2
    district = {"north": ("North", codes(5, "NOR")), "south": ("South", codes(4, "SOU") + ["NOR 5"])}
    peralta = {s: (n, codes(3, s[:3].upper()) + ["ENGL 1"]) for s, n in (
        ("berkeley_city", "Berkeley City"), ("college_of_alameda", "College of Alameda"), ("laney", "Laney"), ("merritt", "Merritt"))}
    first = {"first_one": ("First One", codes(3, "FON")), "first_two": ("First Two", codes(3, "FTW"))}
    census = (together(root, "di", district, 100, held=codes(3, "NOR") + codes(3, "SOU"))
              + together(root, "lan", peralta, 200, held=["ENGL 1"] + [c for s in peralta for c in codes(2, s[:3].upper())],
                         types={"laney": "Laney New", "merritt": "MC New", "college_of_alameda": "COA New", "berkeley_city": "BCC New"})
              + together(root, "fi", first, 300)
              + [indexed(root, "apart_one", "Apart One", "ap", 5, "2026-11-01T00:00:00Z", "2026-11-02T00:00:00Z", 400),
                 indexed(root, "apart_two", "Apart Two", "ap", 4, "2026-11-01T00:00:00Z", "2026-11-02T00:00:00Z", 500)])
    write(root, "course_outline_census/census_1.json", {"rows": census})
    write(root, "exhibits_adoption.json", {"colleges": [r["college"] for r in census], "credentials": {
        "Cred": {"a": {str(i): [1.0, []] for i in range(len(census))}}}})
    live(root, dict({s: (5, 3, 0) for s in district}, **{s: (4, 3, 0) for s in peralta}, apart_one=(6, 5, 0), apart_two=(6, 4, 0)))
    q = M.queue(root)[0]
    by = {r["slug"]: r for r in q}
    check("⭐ GUARD (S881): one index, two colleges: each row's reread names both, in parts for the courses of both (3, where "
          "each college asks for 2)",
          all(by[s]["trigger"] == ("kb/course_outcomes/.run", ["index=%s/course_outline_index/index_100.json" % above,
                                                               "slugs=north,south", "parts=2", "new_only=1"])
              and "serves the 2 colleges of that index and asks for 3 courses in all" in by[s]["why"] for s in district),
          [by[s] for s in district])
    check("(S881) the row's own count, which ranks it, stays its college's", [by[s].get("asks") for s in district] == [2, 2],
          [by[s].get("asks") for s in district])
    _gate = M._reader()
    _line = json.load(open(_gate.recall_path("lan.curriqunet.com")))["slugs"]
    check("⭐ GUARD (S881): at Peralta's host each row prints the line of the host's recall file, in its order, so the reader's "
          "gate takes it", _line.split(",") != list(peralta) and set(_line.split(",")) == set(peralta)
          and all(by[s]["trigger"][1][1:] == ["slugs=" + _line, "parts=2", "new_only=1"] and by[s].get("asks") == 1 for s in peralta),
          [by[s] for s in peralta])
    check("(S881) an index of one of Peralta's colleges alone prints the recall file's line too; where no file counts the "
          "colleges, the line is the index's own",
          M.index_slugs("lan.curriqunet.com", ["laney"]) == _line and M.index_slugs("lan.curriqunet.com", ["laney", "x"]) == "laney,x"
          and M.index_slugs("saddleback.curriqunet.com", ["irvine_valley"]) == "irvine_valley"
          and M.index_slugs("di.curriqunet.com", ["south", "north"]) == "south,north" and M.index_slugs("di.curriqunet.com", {}) == "")
    check("(S881) a trial of a shared index names every college it lists too: a recall file counts the trial's own colleges",
          all(by[s]["state"] == "trial" and by[s]["trigger"][1][1:] == ["slugs=first_one,first_two", "trial=12"] for s in first),
          [by[s] for s in first])
    check("(S881) colleges indexed apart on one host keep a read each",
          all(by[s]["trigger"][1][1] == "slugs=" + s and "serves the" not in by[s]["why"] for s in ("apart_one", "apart_two")),
          (by["apart_one"], by["apart_two"]))
    left = {r["slug"] for r in M.todo(q, skip={"north", "apart_one"})}
    check("(S881) --skip passes over a college the skipped one's read serves too, and no other on its host",
          left == {"apart_two"} | set(peralta) | set(first), sorted(left))
    write(root, "course_outcomes/trial_301/read.json", {
        "run": "301", "index": "kb/course_outline_index/index_300.json", "slugs": "first_one,first_two", "complete": True,
        "host": "https://fi.curriqunet.com/", "rows": [{"status": 200, "shape": "list"}] * 6})
    by = {r["slug"]: r for r in M.queue(root)[0]}
    check("(S881) the first full read of a shared index asks for the courses of every college it lists",
          all(by[s]["state"] == "read" and by[s]["trigger"][1][1:] == ["slugs=first_one,first_two", "parts=3"] for s in first),
          [by[s] for s in first])
    M.PAGES_PER_PART = was

rows, census_file = M.queue()
check("the repo's queue reads a census", bool(census_file))
# S761 (addendum 1, item 3): the hard gate "every college course_outcomes holds is done" is gone on purpose. A college
# with loaded rows is done only when its live Active-program gap is 0 or its outline prints no SLOs; otherwise it is
# listed in state gap with that gap.
_live, _ = M.live_counts()
_none = M.prints_no_slos()
_slug = {r["college"]: r["slug"] for r in rows}
_bad = []
_loaded = M.loaded()[0]
for r in rows:
    if r["college"] not in _loaded:
        continue
    st = M.slo_standing(_live.get(_slug[r["college"]]), _none.get(_slug[r["college"]]))
    ok = (r["state"] == "done" and (st is None or st["done"])) or (r["state"] == "gap" and st and not st["done"] and r["gap"] == st["gap"] > 0)
    if not ok:
        _bad.append((r["college"], r["state"], st))
check("every college course_outcomes holds is done only at a zero live gap, else listed with its gap", not _bad, _bad[:5])
check("every queued college has a slug and course codes",
      all(r["slug"] and r["courses"] for r in rows if r["state"] in M.ACTIONS))
# S881, on the committed files: 9 of the queue's reads named one college of an index that lists three or four.
# A list that two colleges share and that does not say whose each outline is serves one of them a read, so that read names
# one college: the Rancho Santiago district's list, and Santa Ana's read of it (S881).
_gate, _bad, _seen, _apart = M._reader(), [], 0, {}
_filed = {}
for _path in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outline_index", "index_*.json"))):
    _doc = json.load(open(_path))
    _filed.setdefault(M.PUBLIC.host_of(_doc), []).append(_doc)
for r in rows:
    line = dict(x.split("=", 1) for x in (r["trigger"] or ("", []))[1])
    if not line.get("index", "").endswith(".json"):
        continue                                        # a catalog read, a load or an index run
    _seen += 1
    index, named = json.load(open(os.path.join(ROOT, line["index"]))), line["slugs"]
    counted = _gate.recall_path(urllib.parse.urlparse(index["url"]).netloc.lower(), named)
    counted = (json.load(open(counted)).get("slugs") if counted and os.path.exists(counted) else None) or named
    apart = {t for t in index["coverage"] if t != r["slug"] and M.WHOSE.why_not(index, [r["slug"], t], _filed[M.PUBLIC.host_of(index)])}
    _apart.update({r["slug"]: sorted(apart)} if apart else {})
    together = set(index["coverage"]) - apart
    if not together <= set(named.split(",")) or apart & set(named.split(",")) \
            or (together <= set(counted.split(",")) and named != counted):
        _bad.append((r["slug"], named, counted))
check("⭐ GUARD (S881): every read and trial of a filed index names every college the index lists, as the host's recall file "
      "counts them, but for a college whose outlines the list does not tell from its own", _seen and not _bad, _bad[:5])
check("a college takes a read of its own only on the Rancho Santiago district's list", set(_apart) <= {"santa_ana", "santiago_canyon"}
      and all(set(v) <= {"santa_ana", "santiago_canyon"} for v in _apart.values()), _apart)

failed = [r for r in results if not r[1]]
for name, ok, why in results:
    print("%s %s%s" % ("PASS" if ok else "FAIL", name, "" if ok else "  " + json.dumps(why, default=str)[:400]))
print("\n%d of %d passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
