#!/usr/bin/env python3
"""The figures of the deck's example slide: one student's way from high school to supervisor at Cerritos College.

The picks stand in kb/reference/deck_pathway_example.json. Everything a record can answer is read from it here, at each publish:
a course's title and units (unified_courses_members.js, or cpl_pathways_data.js for a degree that has not started), the wages and openings
(cpl_pathways_data.js), the credit Cerritos gives for it and how many colleges give a credential
it could adopt (kb/exhibits_adoption.json, MAP's nightly record), and the common course it belongs to. A common course is named
only where its own title agrees with the course's, or where the course is its only member; otherwise the slide leaves it out.

    python3 kb/_build_deck_example.py --out kb/status/deck_example.json      (never committed)
"""
import argparse, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STOP = {"and", "the", "of", "to", "for", "in", "a", "an", "introduction", "intro", "i", "ii", "iii", "iv", "v"}


def js(root, name):
    s = open(os.path.join(root, name), encoding="utf-8").read()
    return json.loads(s[s.index("{", s.index("=")):s.rstrip().rstrip(";").rindex("}") + 1])


def words(t):
    return {w for w in re.findall(r"[a-z]+", str(t).lower()) if w not in STOP and len(w) > 1}


def agree(a, b):
    """Two titles name the same course when most of the shorter one's words are in the other."""
    A, B = words(a), words(b)
    return bool(A and B) and len(A & B) / min(len(A), len(B)) >= 0.6


def wage(text, trade):
    m = re.search(re.escape(trade) + r": median \$(\d+) an hour in Los Angeles and \$(\d+) in Orange County", text)
    return "$%s to $%s an hour" % m.groups() if m else sys.exit("no wage on file for " + trade)


def planned(text, code):
    """A course of a degree that has not started, from the pathway's own list."""
    m = re.search(r'code:\s*"%s",\s*title:\s*"([^"]+)",\s*units:\s*([\d.]+)' % re.escape(code), text)
    return (m.group(1), float(m.group(2)) if "." in m.group(2) else int(m.group(2))) if m else None


def common(mid, name, title, members):
    """The common course of one local course, or None when its other members teach something else (the slide then leaves it out)."""
    return {"id": mid, "title": name or title, "colleges": len({x["c"] for x in members})} if len(members) == 1 or agree(name, title) else None


def build(root=ROOT, pick=None):
    pick = pick or json.load(open(os.path.join(root, "kb/reference/deck_pathway_example.json"), encoding="utf-8"))
    ad = json.load(open(os.path.join(root, "kb/exhibits_adoption.json"), encoding="utf-8"))
    mem = js(root, "unified_courses_members.js")
    uni = js(root, "unified_courses_data.js")
    named = {r.get("id"): r.get("title") or r.get("name") for r in (uni.get("courses") or uni.get("rows") or [])}
    # a common course number carries the state's own title, whatever wording the list picked up from a college
    with open(os.path.join(root, "kb", "reference", "ccn_courses.json"), encoding="utf-8") as f:
        named.update({x["ccn"]: x["title"] for x in json.load(f)["courses"]})
    here, colleges = str(ad["colleges"].index(pick["college"])), mem["colleges"]
    at = colleges.index(pick["college"])
    local = {}
    for mid, L in mem["members"].items():
        for m in L:
            if m["c"] == at:
                local[m["n"]] = (mid, m, L)
    given = {}
    for title, v in ad["credentials"].items():
        for code, line in (v["a"].get(here) or [0, []])[1]:
            given.setdefault(code, []).append(title)
    cb = js(root, "assist_cb05_transfer_status.js")
    moves = cb["status"][pick["college"].upper()]
    moves = {k: set(moves.get(k, "").split("|")) for k in "AB"}
    ways = open(os.path.join(root, "cpl_pathways_data.js"), encoding="utf-8").read()
    missing = []
    for col in pick["columns"]:
        for c in col.get("courses", []):
            hit = local.get(c["code"])
            if hit:
                mid, m, L = hit
                c["title"], c["units"] = m["t"], m["u"]
                c["common"] = common(mid, named.get(mid) or "", m["t"], L)
                c["twins"] = [x["n"] for x in L if x["c"] == at and x["n"] != c["code"]] if c["common"] else []
            elif planned(ways, c["code"]):
                c["title"], c["units"] = planned(ways, c["code"])
            else:
                missing.append(c["code"])
            c["cpl"] = given.get(c["code"], [])
            flat = c["code"].replace(" ", "")
            c["transfers"] = "UC and CSU" if flat in moves["A"] else "CSU" if flat in moves["B"] else None
            if c.get("exam"):
                row = ad["credentials"].get(c["exam"], {}).get("a", {}).get(here)
                c["area"] = row[1][0][0] if row and row[1] else None
            if c.get("adopt"):
                c["adopters"] = sum(1 for v in ad["credentials"][c["adopt"]]["a"].values() if v)
        if col.get("units_of"):
            m = re.search(r'id:\s*"%s".*?total_units:\s*(\d+)' % re.escape(col.pop("units_of")), ways, re.S)
            col["more"] = m.group(1) + " units in all"
        for j in col.get("jobs", []):
            j["n"] = wage(ways, j.pop("wage_of")) if "wage_of" in j else re.search(r"([\d,]+) " + j.pop("openings"), ways).group(1) + " a year"
        if col.get("program"):
            rec = [p for p in js(root, "cpl_pathways_roep_data.js")["programs"] if p.get("key") == col["program"]][0]["record"]
            codes = sorted({c["code"] for b in rec["blocks"] for c in b["courses"]})
            col["courses_in_all"], col["with_cpl"] = len(codes), sum(1 for c in codes if given.get(c))
    if missing:
        sys.exit("not in the members file: " + ", ".join(missing))
    pick["as_of"] = ad["written_at"]
    pick.pop("_about"), pick.pop("read_from")
    return pick


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--out", required=True)
    out = a.parse_args().out
    d = build()
    with open(out, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
    print("deck example:", sum(len(c.get("courses", [])) for c in d["columns"]), "courses,", len(json.dumps(d)), "bytes")
