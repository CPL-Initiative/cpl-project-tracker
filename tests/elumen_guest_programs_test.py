#!/usr/bin/env python3
"""The public eLumen view's programs, read with their own outcomes and none of the staff fields beside them (S880).

What broke or could break: a program's record carries its authors, its reviewers and their comments next to the
outcomes, the college's general education outcomes sit in the same list as the program's own, and a retired outcome is
still there with another status. The reader keeps the fields it names and nothing else.

Run from the repo root: python3 tests/elumen_guest_programs_test.py   (tests/taft_plo_handover_s819_test.py runs it in CI)
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _elumen_guest_programs as G  # noqa: E402

FAILS = []


def check(ok, name):
    print(("ok   " if ok else "FAIL ") + name)
    if not ok:
        FAILS.append(name)


# One program as the view answers it (Santiago Canyon's Accounting, read 2026-12-27, cut down), with made-up staff.
PROGRAM = {
    "uuid": "p1", "name": "Accounting, AS", "controlNumber": "11858", "minCredits": 32.0, "maxCredits": 32.0,
    "awardType": {"name": "A.S. Degree Major"}, "studentProgramAward": {"name": "Associate of Science (A.S.) degree"},
    "department": {"id": 170, "name": "Accounting*"}, "programVersionStatus": "Approved", "publishDate": "2022-07-25T00:00",
    "startTerm": {"name": "Summer 2020"}, "endTerm": None,
    "authors": [{"firstName": "Pat", "lastName": "Example", "email": "pat.example@college.edu"}],
    "submissionRationaleDtoList": [{"comment": "Please approve", "userName": "pexample"}],
    "sloClassList": [
        {"name": "Accounting, COA", "sloCategoryList": [], "sloList": [
            {"name": "<p>Be prepared for a job or transfer to a&nbsp;four-year institution.</p>", "status": "Active", "sequence": 1},
            {"name": "Post entries by hand.", "status": "Inactive", "sequence": 2}]},
        {"name": "Grouped", "useCategory": True, "sloList": [], "sloCategoryList": [
            {"name": "Ethics", "sloList": [{"name": "Apply the profession's code of conduct.", "status": "Active"}]}]},
        {"name": "General Education", "genEd": True, "sloList": [{"name": "Write a clear essay.", "status": "Active"}]},
        {"name": "Board standards", "thirdPartyStandardSet": True, "sloList": [{"name": "Standard 4.1", "status": "Active"}]},
    ],
}
EMPTY = {"uuid": "p2", "name": "Bookkeeping, CERT", "controlNumber": None, "awardType": None, "sloClassList": None}
LISTED = [{"uuid": "p1", "name": "Accounting, AS"}, {"uuid": "p2", "name": "Bookkeeping, CERT"},
          {"uuid": "p3", "name": "Retired, CA", "deactivated": True}, {"uuid": "p1", "name": "Accounting, AS"}]


class FakeView:
    """The view's four calls, answered from the rows above."""

    def __init__(self, fail=()):
        self.paths, self.fail = [], set(fail)

    def __call__(self, url, headers, body=None):
        path = url.split("elumenapp.com", 1)[1]
        self.paths.append(path)
        if path == "/robots.txt":
            return 404, b""
        if path == "/api/authenticate":
            return 200, b'{"id_token": "tok"}'
        if path == "/program/api/departments":
            return 200, json.dumps([{"orgEntityId": 170, "name": "Accounting"}, {"name": "no id"}]).encode()
        if path.startswith("/curriculum/api/programs?department=170"):
            return 200, json.dumps(LISTED).encode()
        uuid = path.rsplit("/", 1)[1]
        return (500, b"") if uuid in self.fail else (200, json.dumps({"p1": PROGRAM, "p2": EMPTY}[uuid]).encode())


def walk(fail=(), **kw):
    fake = FakeView(fail)
    reader = G.ProgramReader(1000, opener=fake, sleep=lambda s: None)
    rows, meta = G.read_tenant(reader, "sccollege", log=lambda *a, **k: None, **kw)
    return fake, reader, rows, meta


fake, reader, rows, meta = walk()
by = {r["key"]: r for r in rows}
row = by["p1"]
check(row["outcomes"] == ["Be prepared for a job or transfer to a four-year institution.",
                          "Apply the profession's code of conduct."],
      "the program's own outcomes: the plain set, then the one inside a category; markup and hard spaces gone")
check([s["name"] for s in row["sets"]] == ["Accounting, COA", "Grouped", "General Education", "Board standards"]
      and row["sets"][0]["retired"] == 1 and "Post entries by hand." not in json.dumps(rows),
      "every set is kept by name; a retired outcome is counted and left out")
check("Write a clear essay." not in row["outcomes"] and "Standard 4.1" not in row["outcomes"],
      "the college's general education outcomes and an outside standard are not the program's own")
check((row["control_number"], row["award"], row["department"], row["start_term"], row["published"])
      == ("11858", "Associate of Science (A.S.) degree", "Accounting", "Summer 2020", "2022-07-25"),
      "the control number, the award, the department without its star, the term and the date")
check(set(row) == set(G.KEPT) | {"heading", "sets", "outcomes"}
      and not any(w in json.dumps(rows) for w in ("Example", "pexample", "Please approve", "email")),
      "no author, reviewer or comment reaches a row")
check(by["p2"]["outcomes"] == [] and by["p2"]["heading"] is None and by["p2"]["control_number"] is None,
      "a program with no outcomes and no number is kept, not dropped")
check(meta["listed"] == 3 and meta["deactivated"] == 1 and meta["read"] == 2 and meta["complete"]
      and not any(p.endswith("/p3") for p in fake.paths) and reader._token is None,
      "one read a program, a deactivated one counted and not read, and the token forgotten at the end")

fake, reader, rows, meta = walk(fail=("p1",))
check(meta["unread"] == 1 and not meta["complete"] and [r["key"] for r in rows] == ["p2"],
      "a program the view does not answer is counted, and the walk is not called complete")
fake, reader, rows, meta = walk(title="^accounting")
check([r["key"] for r in rows] == ["p1"] and meta["read"] == 1 and meta["title"] == "^accounting" and not meta["complete"],
      "with a title given, only the programs listed under it are read, and the file says so")
fake = FakeView()
refused = 0
for path in ("/curriculum/api/programsearch", "/user/api/users", "/curriculum/api/people"):
    try:
        G.ProgramReader(1000, opener=fake, sleep=lambda s: None).get_json(path)
    except SystemExit:
        refused += 1
check(refused == 3 and not fake.paths, "any other address on the host is refused before a call is made")

check(G.TENANTS["ccc"] == "contra_costa" and "ccc" not in G.L.GUEST_TENANTS
      and {k: v for k, v in G.TENANTS.items() if k != "ccc"} == dict(G.L.GUEST_TENANTS),
      "Contra Costa's view is named for this reader alone: its name starts no read of the college's courses")

doc = G.document(walk()[2], {"tenant": "sccollege"}, "santiago_canyon", "Santiago Canyon College", "2026-12-27")
check(doc["counts"] == {"programs": 2, "with_outcomes": 1, "with_control_number": 1, "outcomes": 2},
      "the file counts its programs, those with outcomes and those with a control number")

# Every file this reader has written holds only the fields it names.
import glob  # noqa: E402
for f in sorted(glob.glob(os.path.join(G.PRINTED, "*_public_view.json"))):
    d = json.load(open(f, encoding="utf-8"))
    extra = {k for r in d["programs"] for k in r} - set(G.KEPT) - {"heading", "sets", "outcomes"}
    sets = {k for r in d["programs"] for s in r["sets"] for k in s} - {"name", "general_education", "outside_standard",
                                                                      "additional", "retired", "outcomes"}
    check(not extra and not sets and "@" not in json.dumps([[r["title"], r["department"], r["outcomes"]] for r in d["programs"]])
          and d["counts"]["programs"] == len(d["programs"]),
          "%s holds no field but the ones named, and its count is its rows" % os.path.basename(f))

print()
if FAILS:
    print("%d FAILED" % len(FAILS))
    sys.exit(1)
print("all passed")
