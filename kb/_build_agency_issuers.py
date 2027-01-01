#!/usr/bin/env python3
"""Build the Agency Issuers list of College Collections from the credential data (S881, 2026-12-31).

WHY. The list was compiled by hand on December 18, 2026. By December 31 a hundred of its rows were a second spelling, a
cut-off name or a name with stray text, one license counted under two issuers, and the figures on the page could not
follow the data. This writes the `agency_issuers` part of kb/status/canonical_lists_registry.json, so they do. The `ppm`
and `training_agencies` parts need live tables; this script leaves both as it finds them.

READS
  kb/it_ai_credential_catalog.json    each industry credential, the issuer its source names, and whether MAP has it
  kb/credentials.json                 each credential title of MAP's reference and its issuing agencies
  kb/unified_titles.json              the local titles under each one, for a title removed as having left MAP
  kb/reference/credential_issuers.json  who issues a credential whose source names another body (kb/credential_issuers.py)
  kb/reference/issuer_tags.json       the decisions: aliases, aliases_by_credential, parent_organizations,
                                      parent_only, not_issuers (its _about_agency_issuers says what each one is)

THE RULES
  * One row per issuer. Two spellings are one issuer when they fold to the same words (case, punctuation, accents, "&"
    and a parenthetical set aside) or when an alias says so. The row shows the alias's spelling; else the longest
    spelling in the catalog; else the one on the most exhibits. The other spellings go in the row, so a search finds it.
  * A name that stands for several issuers is placed by credential. A credential nobody placed keeps the name's own row.
  * "In MAP" when a title of the reference names the issuer, or MAP has one of its catalog credentials; else "Not in
    MAP". The row says nothing of credit: that belongs to the exhibit (ruled 2026-12-31).
  * A credential with two catalog rows counts once (the catalog's own name_key).
  * A parent organization that issues nothing itself has no row. A credential that names it waits for its issuer.
  * A name on MAP exhibits alone is left off when it is a school or is in not_issuers. A new one gets a row.

Nothing is dropped silently: every name left off, every credential waiting and every one not placed is printed, and kept in
kb/status/agency_issuers_left_off.json, so a new one shows in a diff.

    python3 kb/_build_agency_issuers.py            # write both files, each only when something changed
    python3 kb/_build_agency_issuers.py --check    # exit 1 when a committed file differs from a rebuild
    python3 kb/_build_agency_issuers.py --quiet    # one line

.github/workflows/commons-data-main.yml runs it on main after each merge and each day. Standard library only.
"""
import argparse
import collections
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import credential_issuers  # noqa: E402
from _build_it_ai_credential_catalog import name_key  # noqa: E402  (one credential's name, folded)
from credential_issuers import clean, fold  # noqa: E402
from credential_key import credential_key  # noqa: E402

OUT, LEFT_OFF = "kb/status/canonical_lists_registry.json", "kb/status/agency_issuers_left_off.json"
PART = "agency_issuers"
CATALOG, REFERENCE = "kb/it_ai_credential_catalog.json", "kb/credentials.json"
LOCAL, RULES = "kb/unified_titles.json", "kb/reference/issuer_tags.json"

IN_MAP, NOT_IN_MAP = "In MAP", "Not in MAP"
SAMPLES = 5
LABELS = ["Issuer name variants in COBI", "Parent organization", "In industry credential catalog", "Catalog credentials",
          "Catalog credentials in MAP", "MAP exhibits naming this issuer", "Credential kinds", "Domains", "Catalog sources",
          "Record source", "Sample catalog credentials", "Sample MAP exhibits"]
FROM_CATALOG = "Industry credential catalog"
FROM_EXHIBITS = "MAP Common Exhibit Reference"
ABOUT = ("Three lists on College Collections that are not one table. agency_issuers is built by kb/_build_agency_issuers.py from the "
         "credential catalog, MAP's reference and kb/reference/issuer_tags.json; its as_of is the time of the reference it read. ppm "
         "(colleges with a Program Pathways Mapper) and training_agencies were compiled on December 18, 2026 (_as_of) from live "
         "tables and the committed kb files. Personal names are not stored.")

# A name on MAP exhibits that is a school by its own words. Each phrase is one only a school or its district uses.
SCHOOL = re.compile(r"\b(?:high school|school district|unified school|office of education|rop|regional occupational program|adult school)\b", re.I)


def load(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


class Rules:
    """kb/reference/issuer_tags.json, read by fold so one entry covers a spelling's case and punctuation. settled: who
    issues a credential whose source names another body, applied first (the catalog's rows carry it already)."""

    def __init__(self, doc, settled=None):
        self.settled = settled or credential_issuers.Settled({})
        self.alias, self.placed, self.target = {}, {}, {}
        for to in self.settled.names:
            self.aim(to)
        for name, to in (doc.get("aliases") or {}).items():
            if self.alias.setdefault(fold(name), to) != to:
                raise SystemExit("two issuers for one spelling in %s: %s" % (RULES, name))
            self.aim(to)
        for name, where in (doc.get("aliases_by_credential") or {}).items():
            self.placed[fold(name)] = {fold_credential(c): to for c, to in where.items()}
            for to in where.values():
                self.aim(to)
        self.parent = {fold(k): v for k, v in (doc.get("parent_organizations") or {}).items()}
        for to in self.parent.values():         # a parent with a row of its own reads the same in both places
            self.aim(to)
        self.parent_only = {fold(k): k for k in (doc.get("parent_only") or {})}
        self.not_issuers = {fold(k): why for k, why in (doc.get("not_issuers") or {}).items()}

    def aim(self, to):
        """The spelling a decision settled is the one shown."""
        if self.target.setdefault(fold(to), to) != to:
            raise SystemExit("two spellings of one issuer in %s: %s, %s" % (RULES, self.target[fold(to)], to))

    def issuer(self, name, credential):
        """(the issuer's name, placed): placed is False when the name needs a credential and nobody placed this one."""
        name = self.settled.issuer(name, credential)
        where = self.placed.get(fold(name))
        if where is not None:
            to = where.get(fold_credential(credential))
            return (to or name), to is not None
        return self.alias.get(fold(name), name), True


def fold_credential(name):
    return " ".join(clean(name).casefold().split())


class Issuer:
    def __init__(self):
        self.catalog = collections.Counter()    # spelling -> catalog rows
        self.exhibit = collections.Counter()    # spelling -> reference titles
        self.credentials = {}                   # name_key -> [name shown, in MAP]
        self.titles = set()
        self.kinds, self.domains, self.sources = set(), set(), set()

    def shown(self, settled):
        if settled:
            return settled
        if self.catalog:
            return min(self.catalog, key=lambda n: (-len(n), n))
        return min(self.exhibit, key=lambda n: (-self.exhibit[n], n))


def gather(catalog, reference, removed, rules):
    """The issuers by fold, and what the list leaves out, each with its reason: `waiting`, a credential that names a parent
    organization alone; `not_placed`, one under a name that stands for several issuers; `left_off`, a name that issues
    nothing; `left_map`, a title MAP no longer lists; `no_credential`, a decision that meets no credential."""
    issuers = collections.defaultdict(Issuer)
    left = {k: collections.defaultdict(set) for k in ("waiting", "not_placed", "left_off")}
    left["left_map"], met = set(), set()

    def place(named, credential):
        """(the issuer's fold, its name here). A body the source names in the issuer's place is no spelling of the issuer."""
        met.add(credential_key(named, credential))
        name = rules.settled.issuer(named, credential)
        to, placed = rules.issuer(name, credential)
        if not placed:
            left["not_placed"][name].add(clean(credential))
        if fold(to) in rules.parent_only:
            left["waiting"][rules.parent_only[fold(to)]].add(clean(credential))
            return None, name
        return fold(to), name

    for c in catalog:
        for named, listed in [(c.get("source_issuer"), c["name"])] + [(o["source_issuer"], o["name"]) for o in c.get("also_listed") or []]:
            met.add(credential_key(named, listed))
        key, name = place(clean(c.get("issuer")), c["name"])
        if key is None:
            continue
        it = issuers[key]
        it.catalog[name] += 1
        had = it.credentials.setdefault(name_key(c["name"]), [clean(c["name"]), False])
        had[1] = had[1] or c.get("map_status", "not in MAP") != "not in MAP"
        it.kinds.add(c.get("kind") or "")
        it.domains.add(c.get("domain") or "")
        it.sources.update(c.get("sources") or [])
    for title in sorted(reference):
        records = reference[title]
        names = {clean(r.get("issuing_agency")) for r in records if isinstance(r, dict)} if isinstance(records, list) else set()
        for named in sorted(n for n in names if n):
            if title in removed:
                left["left_map"].add(title)
                continue
            key, name = place(named, title)
            if key is None:
                continue
            if key not in issuers or not issuers[key].catalog:    # the catalog does not list it as an issuer
                why = rules.not_issuers.get(fold(name)) or ("A school, by its name." if SCHOOL.search(name) else "")
                if why:
                    left["left_off"][why].add(name)
                    continue
            issuers[key].exhibit[name] += 1
            issuers[key].titles.add(title)
    left["no_credential"] = {"%s (%s)" % (key.split("|", 1)[1], to) for key, to in rules.settled.moves.items() if key not in met}
    return issuers, left


def row(key, it, rules):
    shown = clean(it.shown(rules.target.get(key)))
    others = sorted({n for n in list(it.catalog) + list(it.exhibit)} - {shown})
    known = sorted((v for v in it.credentials.values()), key=lambda v: (v[0].casefold(), v[0]))
    in_map = sum(v[1] for v in known)
    source = (FROM_CATALOG + " + " + FROM_EXHIBITS if it.catalog and it.titles else
              FROM_CATALOG + " (%s)" % CATALOG if it.catalog else FROM_EXHIBITS + " (%s issuing_agency)" % REFERENCE)
    cells = ["; ".join(others), rules.parent.get(key, ""), "Yes" if it.catalog else "No", len(known), in_map, len(it.titles),
             ", ".join(sorted(it.kinds - {""})), ", ".join(sorted(it.domains - {""})), ", ".join(sorted(it.sources)), source,
             "; ".join(v[0] for v in known[:SAMPLES]), "; ".join(sorted(it.titles, key=lambda t: (t.casefold(), t))[:SAMPLES])]
    return [shown, IN_MAP if in_map or it.titles else NOT_IN_MAP, "", "", ""] + cells


def removed_titles(local):
    """The reference titles whose every local title was removed as having left MAP (kb/_apply_left_map.py)."""
    kept, gone = set(), set()
    for entry in local.values():
        if isinstance(entry, dict) and entry.get("unified_title"):
            (gone if (entry.get("left_map") or {}).get("decision") == "removed" else kept).add(entry["unified_title"])
    return gone - kept


def build(root=ROOT):
    catalog = load(root, CATALOG)
    rules = Rules(load(root, RULES), credential_issuers.settled(root))
    issuers, left = gather(catalog["credentials"], load(root, REFERENCE), removed_titles(load(root, LOCAL)), rules)
    rows = sorted((row(k, it, rules) for k, it in issuers.items()), key=lambda r: (r[0].casefold(), r[0]))
    twice = [n for n, k in collections.Counter(r[0] for r in rows).items() if k > 1]
    if twice:
        raise SystemExit("one name on two rows: %s" % ", ".join(twice))
    waiting = {name: len(creds) for name, creds in sorted(left["waiting"].items())}
    return {"as_of": (catalog.get("_inputs") or {}).get("cer_generated_at") or "", "waiting": waiting, "L": LABELS, "R": rows}, left


def dump(doc):
    """The file, one row to a line, so a night's change reads as the rows it changed."""
    line = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))  # noqa: E731
    parts = []
    for k, v in doc.items():
        if isinstance(v, dict) and isinstance(v.get("R"), list):
            head = [line(a) + ":" + line(b) for a, b in v.items() if a != "R"]
            v = "{" + ",\n".join(head + ['"R":[\n' + ",\n".join(line(r) for r in v["R"]) + "]"]) + "}"
        else:
            v = line(v)
        parts.append(line(k) + ":" + v)
    return "{" + ",\n".join(parts) + "}\n"


def merged(root, part):
    """The whole file with this part in place; the two other lists stay as they are."""
    doc = load(root, OUT)
    return {"_about": ABOUT, **{k: (part if k == PART else v) for k, v in doc.items() if k != "_about"}}


def left_doc(left):
    """What the list leaves out, one name to a line."""
    ordered = lambda names: sorted(names, key=lambda n: (n.casefold(), n))  # noqa: E731
    doc = {k: ({a: ordered(b) for a, b in sorted(v.items())} if isinstance(v, dict) else ordered(v)) for k, v in left.items()}
    return {"_about": "What the Agency Issuers list of College Collections leaves out, and why. kb/_build_agency_issuers.py writes it with the "
                      "list. waiting: credentials whose source names a parent organization alone. not_placed: credentials under a name "
                      "that stands for several issuers, so the name keeps its row. left_off: names on MAP exhibits that issue nothing. "
                      "left_map: titles MAP no longer lists. no_credential: decisions in kb/reference/credential_issuers.json that meet no "
                      "credential.", **doc}


SAID = (("waiting", "waiting for the issuer to be named, %d of %s: %s"), ("not_placed", "not placed, so the name keeps its row, %d of %s: %s"),
        ("left_off", "left off, %d: %s %s"))


def say(part, doc):
    n = collections.Counter(r[1] for r in part["R"])
    print("agency issuers: %d (%d in MAP, %d not in MAP)" % (len(part["R"]), n[IN_MAP], n[NOT_IN_MAP]))
    for k, words in SAID:
        for name, what in doc[k].items():
            print("  " + words % (len(what), name, "; ".join(what)))
    for k, words in (("left_map", "left MAP, so it names no issuer"), ("no_credential", "a decision that meets no credential")):
        for what in doc[k]:
            print("  %s: %s" % (words, what))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=ROOT)
    ap.add_argument("--check", action="store_true", help="write nothing; exit 1 when a committed file differs from a rebuild")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args(argv)
    part, left = build(a.root)
    doc = left_doc(left)
    behind = []
    for rel, text in ((OUT, dump(merged(a.root, part))), (LEFT_OFF, json.dumps(doc, ensure_ascii=False, indent=1) + "\n")):
        path = os.path.join(a.root, rel)
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                if f.read() == text:
                    continue
        behind.append(rel)
        if not a.check:
            with open(path, "w", encoding="utf-8") as f:
                f.write(text)
    if a.check:
        if behind:
            print("behind its sources: %s. Run python3 kb/_build_agency_issuers.py" % ", ".join(behind))
        return 1 if behind else 0
    if a.quiet:
        print("agency issuers: %d rows, %s" % (len(part["R"]), "wrote " + ", ".join(behind) if behind else "unchanged"))
    else:
        say(part, doc)
        print("wrote " + ", ".join(behind) if behind else "unchanged")
    return 0


if __name__ == "__main__":
    sys.exit(main())
