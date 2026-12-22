#!/usr/bin/env python3
"""The public copy of the CAEP noncredit inventory, for the Commons list Learning partner offerings (S861).

Reads offerings.json, which the private vault's build_offerings.py writes from the workbook Sam handed over (export of
2026-11-23), and writes kb/caep_offerings.json: every record, one compact row each, with repeated names in lookup
tables. Only the fields in FIELDS are copied. The workbook's descriptions carry staff emails and phone numbers, so they
never leave the vault, and the build stops if any copied value looks like an email, a phone number or a web address.
Nothing is dropped: the count in equals the count out, or the build stops.

    python3 kb/_build_caep_offerings.py ../CPLBrain/04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/offerings.json
"""
import json, os, re, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "caep_offerings.json")
# Every field that leaves the vault, in row order. TABLES are stored once and pointed to by position.
FIELDS = ["id", "program", "institution", "taught_by", "provider", "consortium", "county", "hours", "cip_title",
          "credential_stated", "credentials", "match_flag", "match_confidence"]
TABLES = {"institution", "taught_by", "provider", "consortium", "county", "cip_title", "credentials", "match_flag"}
PRIVATE = re.compile(r"@|https?:|www\.|\(?\b\d{3}\)?[-. ]+\d{3}[-. ]\d{4}\b")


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


def main(path):
    d = json.load(open(path, encoding="utf-8"))
    if d["count"] != len(d["offerings"]):
        raise SystemExit("the source says %s records and holds %s" % (d["count"], len(d["offerings"])))
    out = pack(d["offerings"], d["_source"])
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print("%d records in, %d out" % (d["count"], out["count"]))


if __name__ == "__main__":
    main(sys.argv[1])
