#!/usr/bin/env python3
"""Build library/adopt/credential_skills.json, the Credential Catalog side panel's skills section,
from the Credentials team's sidebar dataset (credential_skills_sidebar.json, rebuilt 2026-12-15).

One entry per normalized issuer + credential name key. When the CPL-face and industry catalogs both
hold the key, the entry with the better-sourced skills wins (can-do statements, then exam areas, then
a framework link, then none), and the CPL-face row wins a tie. Only entries with issuer skill text or
a framework link are written; a credential with no entry shows the plain "not found yet" line.
Student counts, reference ids and check notes stay out of the public file.
"""
import json, sys, collections
if len(sys.argv) < 2:
    sys.exit("usage: python3 kb/_build_credential_skills_panel.py <credential_skills_sidebar.json> [library/adopt/credential_skills.json]")
src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else "library/adopt/credential_skills.json"
S = json.load(open(src))["credentials"]
ORDER = {"A": 0, "B": 1, "C": 2, "None": 3}
groups = collections.defaultdict(list)
for c in S:
    groups[c["norm_issuer"] + "|" + c["norm_name"]].append(c)
VERBATIM = "found word for word on the live source, 2026-12-15"
entries = {}
for key, rows in groups.items():
    rows = sorted(rows, key=lambda c: (ORDER[c["tier"]], 0 if c["id"].startswith("cer|") else 1))
    c = rows[0]
    if c["tier"] == "None":
        continue
    e = {"t": c["tier"]}
    if c["skills"]:
        e["k"] = c["skills_kind"]
        e["s"] = [[s["text"], s["level"], s["weight"] or ""] for s in c["skills"]]
        e["u"] = c["skills"][0]["source_url"]
        checks = collections.Counter(s.get("verbatim_check") for s in c["skills"])
        e["v"] = "all" if checks.get(VERBATIM, 0) == len(c["skills"]) else ("unchecked" if any("403" in (k or "") for k in checks) else "some")
    fw = c.get("framework")
    if c["tier"] == "C" and fw:
        e["f"] = [fw["name"], fw["url"], "issuer" if "Published by" in (fw.get("note") or "") else "keyword"]
    if c["tier"] == "C" and "f" not in e:
        continue
    entries[key] = e
counts = collections.Counter(e["t"] for e in entries.values())
doc = {
    "schema": 1,
    "_about": "Skills the issuer publishes, for the Credential Catalog's side panel (library/adopt/). Built by kb/_build_credential_skills_panel.py from the Credentials team's sidebar dataset (rebuilt 2026-12-15), keyed on normalized issuer + credential name. t: A = the issuer's can-do statements, B = the issuer's exam areas or topics, C = no issuer text, a framework link only. s: [text, statement or domain, weight]. v: whether every line was found word for word on the issuer's page.",
    "source_built": "2026-12-15",
    "counts": dict(counts),
    "skills": dict(sorted(entries.items())),
}
json.dump(doc, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
print(len(entries), dict(counts))
