#!/usr/bin/env python3
"""The harvest gap census reads its two large lists by key, never by offset (S836n, 2026-12-18).

Why: with limit and offset every page scans the table from its first row. On the live tables the last page of
program_requirement_records took 1,875 ms on a quiet database against the anon role's 3-second statement timeout;
beside a load it ran past it, PostgREST answered HTTP 500 and the census stopped (runs 50162094954 and 49976712356).

A stand-in for PostgREST answers the requests the reader sends: it parses each request's own filters, so a request
that drops its key filter, or carries an offset, changes what comes back and a check below goes red.

  python3 tests/harvest_gap_census_keyset_test.py
"""
import os
import re
import sys
import urllib.error
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _harvest_gap_census as G  # noqa: E402

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)


def unq(v):
    """A logic-tree value as PostgREST reads it: quotes off, backslash escapes undone."""
    if len(v) >= 2 and v[0] == '"' and v[-1] == '"':
        return re.sub(r"\\(.)", r"\1", v[1:-1])
    return v


def split_top(s):
    """Split on commas outside quotes and parentheses."""
    out, cur, depth, q, i = [], "", 0, False, 0
    while i < len(s):
        ch = s[i]
        if q and ch == "\\":
            cur += s[i:i + 2]
            i += 2
            continue
        if ch == '"':
            q = not q
        elif not q and ch == "(":
            depth += 1
        elif not q and ch == ")":
            depth -= 1
        if ch == "," and not q and depth == 0:
            out.append(cur)
            cur = ""
        else:
            cur += ch
        i += 1
    return out + [cur]


def cond(term, quoted):
    col, op, val = term.split(".", 2)
    val = unq(val) if quoted else val        # outside or=(...) a value is taken as written, quotes included
    if op == "gt":
        return lambda r: (r[col] > int(val)) if isinstance(r[col], int) else (r[col] > val)
    if op == "gte":
        return lambda r: r[col] >= val
    if op == "eq":
        return lambda r: r[col] == val
    if op == "like":
        return lambda r: r[col].startswith(val.rstrip("*"))
    raise AssertionError("the stand-in does not know operator %s" % op)


class Rest:
    """Tables in memory; every request is logged."""
    def __init__(self, tables):
        self.tables, self.log, self.faults = tables, [], []

    def __call__(self, path_qs):
        self.log.append(path_qs)
        if self.faults:
            f = self.faults.pop(0)
            if f:
                raise f
        table, qs = path_qs.split("?", 1)
        rows, order, limit, offset = list(self.tables[table]), [], None, 0
        for part in qs.split("&"):
            k, v = part.split("=", 1)
            v = urllib.parse.unquote(v)
            if k == "select":
                cols = v.split(",")
            elif k == "order":
                order = v.split(",")
            elif k == "limit":
                limit = int(v)
            elif k == "offset":
                offset = int(v)
            elif k == "or":
                tests = [cond(t, True) for t in split_top(v[1:-1])]
                rows = [r for r in rows if any(t(r) for t in tests)]
            else:
                rows = [r for r in rows if cond("%s.%s" % (k, v), False)(r)]
        rows.sort(key=lambda r: tuple(r[c] for c in order))
        rows = rows[offset:offset + limit if limit is not None else None]
        return [{c: r[c] for c in cols} for r in rows]


def http(code):
    return urllib.error.HTTPError("https://example.invalid", code, "x", {}, None)


# Names that would break an unquoted filter: a comma, parentheses, a dot, a double quote, a backslash, an accent.
COLLEGES = ["Cañada College", "College of the Canyons", 'Los Rios, "North" (Folsom Lake)', "Mt. San Antonio College",
            "St\\Mary College", "Yuba College"]
programs, records, n = [], [], 0
for ci, college in enumerate(COLLEGES):
    for k in range(900 if ci != 3 else 1300):      # Mt. San Antonio alone is longer than a page
        n += 1
        cn = "%05d" % (70000 - n)                   # control numbers fall as ids rise: id order is not key order
        programs.append({"id": n * 3, "college": college, "control_number": cn, "program_title": "P %d" % n,
                         "status": ("Active", "Approved", "Active - Teachout Only", "Inactive")[n % 4]})
        if n % 5:
            records.append({"college": college, "control_number": cn, "checks": {"coverage": bool(n % 2)}})
registry = [{"college": c, "catalog_url": "https://example.edu/%d" % i} for i, c in enumerate(COLLEGES)]
rest = Rest({"coci_college_programs": programs, "program_requirement_records": records,
             "program_source_registry": registry})

# What the offset read returned, built without the reader: the same filter, in (college, control_number) order.
want_programs = sorted(({k: p[k] for k in ("college", "control_number", "status", "program_title")}
                        for p in programs if p["status"] != "Inactive"),
                       key=lambda p: (p["college"], p["control_number"]))
want_records = sorted(records, key=lambda r: (r["college"], r["control_number"]))

saved = G.C.P._get
G.C.P._get = rest
try:
    live = G.read_live(sleep=lambda s: None)
    check(live["programs"] == want_programs,
          "programs: every Active and Approved row once, in (college, control_number) order (%d of %d)"
          % (len(live["programs"]), len(want_programs)))
    check(live["records"] == want_records, "records: every row once, in primary-key order (%d of %d)"
          % (len(live["records"]), len(want_records)))
    check(live["registry"] == registry and live["program_courses"] is None, "the registry and the open question stay")
    check(all("id" not in p for p in live["programs"]), "the id a page is keyed on is not handed on")
    big = [q for q in rest.log if q.split("?")[0] in ("coci_college_programs", "program_requirement_records")]
    check(big and not any("offset=" in q for q in big), "GUARD: no request for a large list carries an offset")
    check(sum("id=gt." in q for q in big) >= 4 and sum("control_number.gt." in q for q in big) >= 4,
          "each list took several pages, each after the first naming the last row read")
    check(any("college=gte.Mt.%20San%20Antonio%20College&" in q for q in big),
          "a page boundary fell inside one college, and its page asks from that college on")
    check(any(urllib.parse.quote('"Los Rios, \\"North\\" (Folsom Lake)"', safe="") in q for q in big),
          "a name with a comma, quotes and parentheses is sent quoted inside or=(...)")

    # A page that answers 5xx is asked again; the read is whole.
    waits = []
    rest.log.clear()
    rest.faults = [None, http(500), http(502)]
    got = G.keyset_pages("program_requirement_records?select=college,control_number,checks", "college,control_number",
                         G.after_college_control, sleep=waits.append)
    check(got == want_records and waits == list(G.RETRY_WAITS), "two 5xx answers on one page: waited %s, then whole" % waits)
    check(rest.log[1] == rest.log[2] == rest.log[3], "the retry asks the same page again")

    # Three 5xx answers on one page stop the run; nothing is returned short.
    rest.faults = [http(500)] * 3
    try:
        G.keyset_pages("program_requirement_records?select=college,control_number,checks", "college,control_number",
                       G.after_college_control, sleep=lambda s: None)
        check(False, "GUARD: a page that fails three times stops the run")
    except urllib.error.HTTPError as e:
        check(e.code == 500, "GUARD: a page that fails three times stops the run")

    # A 4xx is the request's own fault: no second try.
    waits, rest.faults = [], [http(400)]
    rest.log.clear()
    try:
        G.keyset_pages("coci_college_programs?select=id,college", "id", G.after_id, sleep=waits.append)
        check(False, "GUARD: a 4xx stops at once")
    except urllib.error.HTTPError as e:
        check(e.code == 400 and not waits and len(rest.log) == 1, "GUARD: a 4xx stops at once, with no retry")

    # A timeout is tried again.
    waits, rest.faults = [], [TimeoutError("timed out")]
    got = G.keyset_pages("coci_college_programs?select=id,college", "id", G.after_id, sleep=waits.append)
    check(len(got) == len(programs) and waits == [G.RETRY_WAITS[0]], "a timeout is tried again")

    # A server that ignores the key filter would loop forever; the reader stops instead.
    stuck = lambda q: [{"id": 7}] * G.C.PAGE_SIZE  # noqa: E731
    try:
        G.keyset_pages("coci_college_programs?select=id", "id", G.after_id, get=stuck, sleep=lambda s: None)
        check(False, "GUARD: a page that does not move on stops the run")
    except SystemExit as e:
        check("did not move on" in str(e), "GUARD: a page that does not move on stops the run")
finally:
    G.C.P._get = saved

# The key filters, as written.
check(G.after_id({"id": 41}) == "&id=gt.41", "ids page with id=gt.<last>")
check(G.after_college_control({"college": "Yuba College", "control_number": "10000"})
      == "&college=gte.Yuba%20College&or=(college.gt.%22Yuba%20College%22,control_number.gt.%2210000%22)",
      "records page with a range on college and the rows after the last control number")

if failures:
    print("FAIL: harvest gap census keyset read (%d of %d)" % (len(failures), checks[0]))
    for f in failures:
        print("  -", f)
    sys.exit(1)
print("%d/%d checks passed: harvest gap census keyset read" % (checks[0], checks[0]))
