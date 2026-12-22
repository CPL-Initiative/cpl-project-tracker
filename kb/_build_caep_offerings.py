#!/usr/bin/env python3
"""The public copy of the CAEP noncredit inventory, for the Commons list Learning partner offerings (S861).

Reads offerings.json, which the private vault's build_offerings.py writes from the workbook Sam handed over (export of
2026-11-23), and writes kb/caep_offerings.json: every record, one compact row each, with repeated names in lookup
tables. Only the fields in FIELDS are copied, and the build stops if one looks like an email, a phone number or a web
address. Nothing is dropped: the count in equals the count out, or the build stops.

The program descriptions go to kb/caep_descriptions.json, which the list reads when a row is opened. They come from
descriptions.json, which the vault's build_descriptions.py writes with staff names and their contacts taken out (Sam,
2026-12-22). Here the build stops on a phone number, or on an email that is not an office inbox (OFFICE).

    python3 kb/_build_caep_offerings.py ../CPLBrain/04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "caep_offerings.json")
OUT_TEXT = os.path.join(HERE, "caep_descriptions.json")
# Every field that leaves the vault, in row order. TABLES are stored once and pointed to by position.
FIELDS = ["id", "program", "institution", "taught_by", "provider", "consortium", "county", "hours", "cip_title",
          "credential_stated", "credentials", "match_flag", "match_confidence"]
TABLES = {"institution", "taught_by", "provider", "consortium", "county", "cip_title", "credentials", "match_flag"}
PRIVATE = re.compile(r"@|https?:|www\.|\(?\b\d{3}\)?[-. ]+\d{3}[-. ]\d{4}\b")

EMAIL = re.compile(r"[\w.+-]+@[\w.-]+")
PHONE = re.compile(r"\(?\b\d{3}\)?[-. ]+\d{3}[-. ]\d{4}\b")
# An inbox an office shares, never a person's: the whole name before the @ is one of these words.
OFFICE = re.compile(r"^(?:info|office|contact|admissions?|registration|enroll(?:ment)?|adult(?:ed|school|education)?|"
                    r"noncredit|continuinged|cte|rop|programs?|help|support|welcome|frontdesk)@", re.I)


def pack_text(texts, ids):
    """{texts, of}: each different description once, and each record's position in that list."""
    lines, seen, of = [], {}, {}
    for rid, t in texts.items():
        if rid not in ids:
            raise SystemExit("a description names a record that is not in the inventory: %s" % rid)
        if PHONE.search(t):
            raise SystemExit("the description of %s holds a phone number" % rid)
        bad = [e for e in EMAIL.findall(t) if not OFFICE.match(e)]
        if bad:
            raise SystemExit("the description of %s holds an email that is not an office inbox" % rid)
        if t not in seen:
            seen[t] = len(lines); lines.append(t)
        of[rid] = seen[t]
    return {"_built_by": "kb/_build_caep_offerings.py", "count": len(of), "texts": lines, "of": of}


def pack(offerings, source):
    tables, seen, rows, ids = {t: [] for t in TABLES}, {t: {} for t in TABLES}, [], set()
    for o in offerings:
        if o["id"] in ids:
            raise SystemExit("two records share the id %s" % o["id"])
        ids.add(o["id"])
        row = []
        for f in FIELDS:
            v = o[f]
            if f != "id" and PRIVATE.search(json.dumps(v, ensure_ascii=False)):
                raise SystemExit("%s of record %s looks like an email, a phone number or a web address" % (f, o["id"]))
            if f in TABLES:
                k = json.dumps(v)
                if k not in seen[f]:
                    seen[f][k] = len(tables[f]); tables[f].append(v)
                v = seen[f][k]
            row.append(v)
        rows.append(row)
    return {"_built_by": "kb/_build_caep_offerings.py", "_source": source, "count": len(rows), "fields": FIELDS,
            "tables": {t: tables[t] for t in FIELDS if t in TABLES}, "rows": rows}


def write(path, doc):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")


def main(folder):
    with open(os.path.join(folder, "offerings.json"), encoding="utf-8") as f:
        d = json.load(f)
    with open(os.path.join(folder, "descriptions.json"), encoding="utf-8") as f:
        t = json.load(f)
    if d["count"] != len(d["offerings"]):
        raise SystemExit("the source says %s records and holds %s" % (d["count"], len(d["offerings"])))
    out = pack(d["offerings"], d["_source"])
    text = pack_text(t["descriptions"], {o["id"] for o in d["offerings"]})
    write(OUT, out)
    write(OUT_TEXT, text)
    print("%d records in, %d out; %d with a description (%d different), %d with none" % (
        d["count"], out["count"], text["count"], len(text["texts"]), out["count"] - text["count"]))


if __name__ == "__main__":
    main(sys.argv[1])
