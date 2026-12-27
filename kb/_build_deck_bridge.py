#!/usr/bin/env python3
"""The figures of the deck's slide 'bridge': courses connected to credentials, on one example (Sam, 2026-12-27), and of the slide 'review'.

The picks stand in kb/reference/deck_bridge_example.json: one shared ID and one credential. Every figure is counted here at each publish:
  the local courses, their colleges and titles     unified_courses_members.js (one college under two names is one college)
  the statewide description                        kb/reference/cid_descriptors.json
  the courses whose outcomes are collected         the newest kb/status/mid_outcomes_compare_*.json.gz, rebuilt daily from the live table
  the issuer's skill areas and the scores' method  library/adopt/adopt_align.json
  the colleges that award the credit today         kb/exhibits_adoption.json, MAP's nightly record, on a course under this ID
  the programs that list one of the courses        kb/reference/coci_program_course_file.csv.gz, active programs and courses
  the map                                          veteran-sprint-map/california.geojson and data.py, each college's place at city level
A figure whose source cannot be read is left out, never shown as zero. With no members or no map there is no slide.

The slide 'review' (credit from another college, planned) has an example of its own, the picks' "review": one shared ID that many colleges teach.
  its credit courses, colleges and pairs           unified_courses_members.js; a course with no units is noncredit and is left out, and a pair is two
                                                   courses at two different colleges
  the courses C-ID's faculty reviewers approved    kb/reference/cid_articulations.json, C-ID's own list, with the day it was taken
  the colleges with approved CPL on its courses    kb/exhibits_adoption.json, for any credential
  the courses with a description on file           unified_courses_member_desc.js, in step with the members
  the courses whose outcomes are collected         the newest kb/status/mid_outcomes_compare_*.json.gz

    python3 kb/_build_deck_bridge.py --out kb/status/deck_bridge.json      (never committed)
"""
import argparse, ast, csv, glob, gzip, json, math, os, re, sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WIDE, APART = 200.0, 7.7   # the map's width, and how far apart two dots stand, in the map's own units
OPEN = {"Active", "Approved"}   # the states kb/_build_program_course_graph.py counts


def js(root, name):
    s = open(os.path.join(root, name), encoding="utf-8").read()
    return json.loads(s[s.index("{", s.index("=")):s.rstrip().rstrip(";").rindex("}") + 1])


def read(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def code(s):
    """A course code as both files can say it: CIS 053 and CIS 53 are one course."""
    return re.sub(r"\b0+(\d)", r"\1", re.sub(r"\s+", " ", str(s).upper())).strip()


def maybe(what, get):
    """One figure, or None with a line saying why: the slide then leaves it out."""
    try:
        return get()
    except (OSError, KeyError, IndexError, ValueError, StopIteration) as e:
        print("::warning title=Slide figure left out::%s: %s" % (what, e), file=sys.stderr)
        return None


def places(root):
    """Each college's place, read from the military map's own list without running its script."""
    tree = ast.parse(open(os.path.join(root, "veteran-sprint-map", "data.py"), encoding="utf-8").read())
    node = next(n for n in tree.body if isinstance(n, ast.Assign) and n.targets[0].id == "COLLEGES")
    return {n: (lat, lon) for n, lat, lon in ast.literal_eval(node.value)}


def inside(p, ring):
    """Whether a point stands within an outline."""
    x, y, on = p[0], p[1], False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            on = not on
    return on


def edge_near(p, ring):
    """The point of an outline nearest to one that stands outside it."""
    best = None
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        long = (bx - ax) ** 2 + (by - ay) ** 2
        t = max(0.0, min(1.0, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / long)) if long else 0.0
        q = (ax + t * (bx - ax), ay + t * (by - ay))
        if best is None or math.dist(p, q) < math.dist(p, best):
            best = q
    return best


def apart(P, ring, d=APART, rounds=800):
    """Dots that would cover each other step apart, each one held near its own place and inside the state line, the same way at every run."""
    home, P = [tuple(p) for p in P], [list(p) for p in P]
    for n in range(rounds):
        hold = 0.04 * (1 - n / rounds)   # the pull toward home fades, so the last rounds settle the spacing
        for p, h in zip(P, home):
            p[0] += (h[0] - p[0]) * hold
            p[1] += (h[1] - p[1]) * hold
        for i in range(len(P)):
            for j in range(i + 1, len(P)):
                dx, dy = P[j][0] - P[i][0], P[j][1] - P[i][1]
                far = math.hypot(dx, dy)
                if far >= d:
                    continue
                if far < 1e-6:
                    dx, dy, far, push = math.cos(j), math.sin(j), 1.0, d / 2
                else:
                    push = (d - far) / 2
                for k, way in ((i, -1), (j, 1)):
                    P[k][0] += way * dx / far * push
                    P[k][1] += way * dy / far * push
        for p in P:
            if not inside(p, ring):
                q = edge_near(p, ring)
                far = math.dist(p, q) or 1.0
                p[0], p[1] = q[0] + (q[0] - p[0]) / far * 0.8, q[1] + (q[1] - p[1]) / far * 0.8
    return P


def drawn(root, pick, colleges, lit):
    ring = read(root, "veteran-sprint-map/california.geojson")["geometry"]["coordinates"][0]
    west, north = min(p[0] for p in ring), max(p[1] for p in ring)
    squeeze = math.cos(math.radians(37.2))
    k = WIDE / ((max(p[0] for p in ring) - west) * squeeze)

    def at(lat, lon):
        return (lon - west) * squeeze * k, (north - lat) * k
    know = places(root)
    spots = [pick["map_points"].get(c) or know[pick["map_names"].get(c, c)] for c in colleges]
    edge = [at(p[1], p[0]) for p in ring]
    P = apart([at(*s) for s in spots], edge)
    # 0 awards the credit today; the others light in turn, the nearest to one that does first
    now = [i for i, c in enumerate(colleges) if c in lit]
    rest = sorted((i for i in range(len(P)) if i not in now), key=lambda i: (min([math.dist(P[i], P[j]) for j in now] or [0]), i))
    turn = {i: 0 for i in now}
    turn.update({i: n + 1 for n, i in enumerate(rest)})
    return {"wide": round(WIDE, 1), "high": round(max(y for _, y in edge), 1), "outline": "M" + "L".join("%.1f %.1f" % p for p in edge) + "Z",
            "dots": [[round(x, 1), round(y, 1), turn[i]] for i, (x, y) in enumerate(P)]}


def listed_title(root, i):
    """The title the live Courses list shows for a shared ID (unified_courses_index.js: id, title, subject, kind)."""
    with open(os.path.join(root, "unified_courses_index.js"), encoding="utf-8") as f:
        return json.loads(re.search(r'\["%s",("(?:[^"\\]|\\.)*")' % re.escape(i), f.read()).group(1))


def awarding(root, pick, mine):
    ad = read(root, "kb/exhibits_adoption.json")
    got = ad["credentials"][pick["credential"]]["a"]
    at = [pick["one_college"].get(c.strip(), c.strip()) for c in ad["colleges"]]
    return {at[int(i)] for i, v in got.items() if v and any((at[int(i)], code(c)) in mine for c, _ in v[1])}


def approved_cpl(root, i, mine, one):
    """How many colleges have approved credit for prior learning, for any credential, on one of an ID's courses (MAP's nightly record). Sam, December 27, 2026:
    approved CPL at one or more colleges "strengthens the case for it's use as a common course reference"."""
    ad = read(root, "kb/exhibits_adoption.json")
    at = [one.get(c.strip(), c.strip()) for c in ad["colleges"]]
    return len({at[int(k)] for e in ad["credentials"].values() for k, v in (e.get("a") or {}).items() if v and any((at[int(k)], code(c)) in mine for c, _ in v[1])}) or None


def named(c):
    """A college's name as it writes it: the members file holds Cañada College with a broken letter."""
    c = c.strip()
    try:
        return c.encode("latin-1").decode("utf-8")
    except UnicodeError:
        return c


def approved(root, i, listed):
    """How many of an ID's courses C-ID's faculty reviewers have approved for it, and the day C-ID's list was taken. The join is the college and
    the course code, never the title. A code left over on both sides joins on its number, because a college may write its subject two ways
    (MUSIC 10 and MUS 10). Two courses approved only as a pair are left out."""
    ref = read(root, "kb/reference/cid_articulations.json")
    bare = lambda s: re.sub(r"[^A-Z0-9]", "", code(s))
    theirs = {(named(a["college"]), bare(a["subject"] + " " + a["number"])): (named(a["college"]), bare(a["number"]))
              for a in ref["articulations"] if a["cid"] == i and not a.get("sequence")}
    ours = {(named(c), bare(n)): (named(c), bare(n.split()[-1])) for c, n in listed}
    left = {v for k, v in theirs.items() if k not in ours}
    return sum(1 for k, v in ours.items() if k in theirs or v in left) or None, ref["_ingested_at"]


def described(root, i, n, keep):
    """How many of an ID's kept courses have their description on file. The file holds all the members in their order; out of step, it counts for nothing."""
    D = js(root, "unified_courses_member_desc.js")["desc"][i]
    if len(D) != n:
        raise ValueError("the descriptions are out of step with the members")
    return sum(1 for k in keep if (D[k] or "").strip()) or None


def review(root, pick, one, mem):
    """The slide 'review': one shared ID, and the evidence on file beside each of its credit courses. Noncredit courses carry no units, and none is credit to bring."""
    i, rows = pick["id"], mem["members"][pick["id"]]
    keep = [n for n, x in enumerate(rows) if x.get("u")]
    listed = [(mem["colleges"][rows[k]["c"]].strip(), code(rows[k]["n"])) for k in keep]
    at = [one.get(c, c) for c, _ in listed]
    said = maybe("the courses C-ID approved", lambda: approved(root, i, listed)) if pick["id_kind"] == "C-ID" else None
    out = {"id": i, "id_kind": pick["id_kind"], "course": pick["course"], "courses": len(keep), "colleges": len(set(at)),
            "pairs": sum(1 for n, a in enumerate(at) for b in at[n + 1:] if a != b), "approved": said and said[0], "approved_as_of": said and said[0] and said[1],
            "descriptions": maybe("the descriptions on file", lambda: described(root, i, len(rows), keep)), "outcomes": maybe("the outcomes collected", lambda: outcomes(root, pick, listed)) or None,
            "cpl": maybe("the colleges with approved CPL", lambda: approved_cpl(root, i, set(zip(at, [n for _, n in listed])), one))}
    if pick.get("no_c_id"):   # the course an evaluator looks at: one that has no C-ID, so nothing has approved it yet
        out["no_c_id"] = maybe("the example with no C-ID", lambda: review(root, pick["no_c_id"], one, mem))
    return out


def outcomes(root, pick, listed):
    newest = sorted(glob.glob(os.path.join(root, "kb/status/mid_outcomes_compare_*.json.gz")))[-1]
    with gzip.open(newest, "rt", encoding="utf-8") as f:
        rows = json.load(f)["mids"][pick["id"]]["members_with_text"]
    have = {(r[0], code(r[1])) for r in rows}
    return sum(1 for k in listed if k in have)


def programs(root, controls):
    """How many programs list one of the courses, at how many colleges, and the day the state's file was saved (its own header says)."""
    path = os.path.join(root, "kb/reference/coci_program_course_file.csv.gz")
    with open(path, "rb") as f:
        saved = int.from_bytes(f.read(8)[4:8], "little")
    with gzip.open(path, "rt", encoding="utf-8-sig", newline="") as f:
        L = [r for r in csv.DictReader(f) if r["CourseControlNumber"] in controls and r["ProgramStatus"] in OPEN and r["CourseStatus"] in OPEN]
    if not L or not saved:
        raise ValueError("no program lists one of the courses, or the file carries no date")
    return len({r["ProgramControlNumber"] for r in L}), len({r["CollegeCode"] for r in L}), datetime.fromtimestamp(saved, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def build(root=ROOT, pick=None):
    pick = pick or read(root, "kb/reference/deck_bridge_example.json")
    mem = js(root, "unified_courses_members.js")
    rows, one = mem["members"][pick["id"]], pick["one_college"]
    listed = [(mem["colleges"][x["c"]].strip(), code(x["n"])) for x in rows]   # one name in the file ends in a space
    name = [one.get(c, c) for c, _ in listed]
    mine = {(n, c) for n, (_, c) in zip(name, listed)}
    colleges = sorted(set(name))
    today = maybe("the colleges that award the credit", lambda: awarding(root, pick, mine)) or set()
    cids = maybe("the C-ID descriptors", lambda: read(root, "kb/reference/cid_descriptors.json")["descriptors"]) or []
    official = next((d for d in cids if d["descriptor"] == pick["id"]), None)
    title = official["title"] if official else maybe("the course's title in the list", lambda: listed_title(root, pick["id"]))
    align = maybe("the issuer's skills", lambda: read(root, "library/adopt/adopt_align.json"))
    skills = maybe("the issuer's skills", lambda: align["align"][pick["credential"]]["skills"]) if align else None
    reach = maybe("the programs", lambda: programs(root, {x["cn"] for x in rows if x.get("cn")})) or (None, None, None)
    return {"schema": 1, "counted_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "id": pick["id"], "id_kind": pick["id_kind"], "course": pick["course"], "credential": pick["credential"], "issuer": pick["issuer"],
            "title": title, "no_cid": bool(cids) and not official and not [d for d in cids if pick["credential"] in (d.get("description") or "")], "names_credential": bool(official) and pick["credential"] in official["description"],
            "courses": len(rows), "colleges": len(colleges), "titles": len({re.sub(r"\s+", " ", x["t"]).strip().lower() for x in rows}),
            "outcomes": maybe("the outcomes collected", lambda: outcomes(root, pick, listed)), "skills": [s["domain"] for s in skills] if skills else None,
            "illustrative": "illustrative" in align.get("method", "") if align else None, "today": len(today) or None,
            "programs": reach[0], "program_colleges": reach[1], "programs_as_of": reach[2], "map": drawn(root, pick, colleges, today),
            "review": maybe("the review example", lambda: review(root, pick["review"], one, mem)) if pick.get("review") else None}


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--out", required=True)
    out = a.parse_args().out
    d = build()
    with open(out, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
    print("deck bridge:", ", ".join("%s %s" % (k, d[k]) for k in ("courses", "colleges", "titles", "outcomes", "today", "programs")), "%d bytes" % len(json.dumps(d)))
    print("deck review:", ", ".join("%s %s" % (k, v) for k, v in (d["review"] or {"left out": "no example"}).items()))
