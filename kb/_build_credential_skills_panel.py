#!/usr/bin/env python3
"""Build library/adopt/credential_skills.json, the Credential Catalog side panel's skills section, from committed files.

  kb/reference/credential_skills_base.json      round one: the Credentials team's sidebar dataset (rebuilt 2026-12-15), in
                                                the built file's own shape. The dataset itself was never committed; this
                                                base was read back out of the file it built (S881).
  kb/reference/credential_skills_round_*.json   each collection round since, one file a round. A row is a credential: its
                                                issuer and name as the Catalog prints them, its tier, the documents read,
                                                and the lines, or the reason it has none.
  kb/reference/credential_skills_aliases.json   the credentials whose skills are on file under another spelling or another
                                                issuer, each with the entry that holds them, who gave it and when.

    python3 kb/_build_credential_skills_panel.py                 build from the base and the rounds
    python3 kb/_build_credential_skills_panel.py --check         say whether the built file is current; write nothing
    python3 kb/_build_credential_skills_panel.py SIDEBAR.json    take a new copy of the team's dataset as the base, then build

One entry per normalized issuer + credential name key, the page's own key (skillsKey in library/adopt/adopt.js). Tiers: A = the
issuer's can-do statements, B = the issuer's exam areas or topics, C = no issuer text, a framework link only, None = no entry.
Only the issuer's own text is A or B: a third party's copy never is, whoever holds it. In the dataset, when the CPL-face and
industry catalogs both hold a key, the better tier wins and the CPL-face row wins a tie. A round's row then takes the place of
what stands when its tier is as good or better, and a later round that of an earlier one; a row with no lines never removes an
entry. An entry collected under the body a source names goes under the credential's issuer, the one the Catalog prints
(kb/reference/credential_issuers.json); where both have one, the better tier stands. Last, each alias gives its credential a
copy of the entry it names, after all the others: the Skills list in College Collections names a line's credential by the first
entry that holds it. A credential's own skills win over an alias, and an alias that joins nothing is printed. Student counts,
reference ids, reasons and check notes stay out of the public file.
"""
import collections
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import credential_issuers  # noqa: E402
from credential_key import ALIASES, credential_key, skill_aliases  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = "library/adopt/credential_skills.json"
BASE = "kb/reference/credential_skills_base.json"
ROUNDS = "kb/reference/credential_skills_round_*.json"
ORDER = {"A": 0, "B": 1, "C": 2, "None": 3}
FOUND = re.compile(r"found word for word on the live source, \d{4}-\d\d-\d\d")


def key_of(row):
    return row["norm_issuer"] + "|" + row["norm_name"] if "norm_name" in row else credential_key(row["issuer"], row["name"])


def entry(c):
    """The public entry of one row, or None when it has no issuer line and no framework link."""
    if c["tier"] == "None":
        return None
    e, lines = {"t": c["tier"]}, c.get("skills") or []
    if lines:
        docs = c.get("documents") or []
        e["k"] = c["skills_kind"]
        e["s"] = [[s["text"], s["level"], s.get("weight") or ""] for s in lines]
        e["u"] = lines[0].get("source_url") or docs[lines[0].get("doc", 0)]["url"]
        # v: "all" when every line was found word for word on the live source; "unchecked" when a refusal (HTTP 403) stopped the check
        checks = [str(s.get("verbatim_check") or c.get("verbatim_check") or "") for s in lines]
        e["v"] = "all" if all(FOUND.fullmatch(k) for k in checks) else ("unchecked" if any("403" in k for k in checks) else "some")
    fw = c.get("framework")
    if c["tier"] == "C":
        if not fw:
            return None
        e["f"] = [fw["name"], fw["url"], "issuer" if "Published by" in (fw.get("note") or "") else "keyword"]
    return e


def dataset(rows):
    """Round one's rule: of a key's rows, the best tier, and the CPL-face row on a tie."""
    groups = collections.defaultdict(list)
    for c in rows:
        groups[key_of(c)].append(c)
    best = {k: sorted(g, key=lambda c: (ORDER[c["tier"]], 0 if c["id"].startswith("cer|") else 1))[0] for k, g in groups.items()}
    return {k: e for k, e in ((k, entry(c)) for k, c in best.items()) if e}


def join_aliases(entries, aliases):
    """The entries the aliases add, {a credential's key: the entry that holds its skills}, and a line for each alias that
    adds none."""
    added, idle = {}, []
    for key, row in aliases.items():
        who = "%s (%s)" % (row["name"], row["issuer"])
        if (entries.get(key) or {}).get("s"):
            idle.append(who + " has skills of its own now, and they stand")
        elif not (entries.get(row["skills_under"]) or {}).get("s"):
            idle.append(who + " finds none: no skills are on file under " + row["skills_under"])
        else:
            added[key] = entries[row["skills_under"]]
    return added, idle


def load(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def build(root=ROOT):
    """(the document, a line for each alias that joins nothing)."""
    base = load(root, BASE)
    entries, read = dict(base["skills"]), {}
    rounds = [load(root, os.path.relpath(p, root)) for p in glob.glob(os.path.join(root, ROUNDS))]
    for r in sorted(rounds, key=lambda r: (r["collected"], r["round"])):
        read[r["round"]] = r["collected"]
        for c in r["credentials"]:
            e, k = entry(c), key_of(c)
            if e and (k not in entries or ORDER[e["t"]] <= ORDER[entries[k]["t"]]):
                entries[k] = e
    settled = credential_issuers.settled(root)
    for named, issuer in settled.moves.items():
        e, k = entries.pop(named, None), settled.key(named, issuer)
        if e and (k not in entries or ORDER[e["t"]] < ORDER[entries[k]["t"]]):
            entries[k] = e
    added, idle = join_aliases(entries, skill_aliases(root))
    skills = dict(sorted((k, e) for k, e in entries.items() if k not in added))   # a framework link gives way to the issuer's words
    skills.update(sorted(added.items()))
    return {
        "schema": 1,
        "_about": "Skills the issuer publishes, for the Credential Catalog's side panel (library/adopt/). Built by kb/_build_credential_skills_panel.py from the Credentials team's sidebar dataset (rebuilt 2026-12-15) and the rounds collected since (rounds: each round's name and day), keyed on normalized issuer + credential name. The entries at the end are copies of others, for credentials the catalog spells another way or under another issuer (kb/reference/credential_skills_aliases.json). t: A = the issuer's can-do statements, B = the issuer's exam areas or topics, C = no issuer text, a framework link only. s: [text, statement or domain, weight]. v: whether every line was found word for word on the issuer's page.",
        "source_built": base["source_built"],
        "rounds": read,
        "counts": {t: sum(e["t"] == t for e in skills.values()) for t in "ABC"},
        "skills": skills,
    }, idle


def write_base(root, skills, built):
    """One entry a line, so a change to the base reads as the entries that changed."""
    about = "Round one of the issuers' skills: the Credentials team's sidebar dataset, one entry a credential, in the shape of library/adopt/credential_skills.json. Read by kb/_build_credential_skills_panel.py; later rounds are kb/reference/credential_skills_round_*.json."
    rows = ",\n".join(json.dumps(k, ensure_ascii=False) + ":" + json.dumps(skills[k], ensure_ascii=False, separators=(",", ":")) for k in sorted(skills))
    with open(os.path.join(root, BASE), "w", encoding="utf-8") as f:
        f.write('{"schema":1,\n"_about":%s,\n"source_built":%s,\n"skills":{\n%s\n}}\n' % (json.dumps(about), json.dumps(built), rows))


def main(argv):
    if argv and not argv[0].startswith("--"):
        d = load(ROOT, os.path.abspath(argv[0]))
        write_base(ROOT, dataset(d["credentials"]), str(d.get("built") or d.get("generated") or "2026-12-15")[:10])
    doc, idle = build()
    text, out = json.dumps(doc, ensure_ascii=False, separators=(",", ":")), os.path.join(ROOT, OUT)
    print(len(doc["skills"]), doc["counts"], doc["rounds"])
    for line in idle:
        print("an alias that joins nothing: %s. Take its row out of %s, or correct it." % (line, ALIASES))
    if "--check" in argv:
        with open(out, encoding="utf-8") as f:
            if f.read() != text:
                sys.exit(OUT + " is not what the base and the rounds build: run python3 kb/_build_credential_skills_panel.py")
        return
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)


if __name__ == "__main__":
    main(sys.argv[1:])
