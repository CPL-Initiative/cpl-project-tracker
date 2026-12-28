#!/usr/bin/env python3
"""Publish the canonical credential layer to Supabase so Sierra can read it.

WHY THIS EXISTS
---------------
`cpl-chat` reads eight Supabase tables and none of them carries a canonical
credential name. Its only credential source is `chatbox_exhibits`, which stores
the RAW freehand titles colleges typed into MAP. Asked "what colleges articulate
POST?", Sierra full-text-matched the literal string "POST" and answered 20
colleges. The curated canonical record folds 16 variants — including
"Peace Officer Standardized Training Academy", which contains no "POST" — and
knows 32 adopters. The naming layer was built and curated long ago
(`kb/unified_titles.json` → `kb/credentials.json`); it simply never reached the
database Sierra queries.

SOURCE OF TRUTH
---------------
`credential_reference_data.js` — the artifact the daily cron already bakes and
publishes to the public dashboard. Reading the PUBLISHED artifact rather than
the upstream source is deliberate and load-bearing:

  small-cell suppression is applied upstream at generation time, so
  `students_served` here is suppression-inherited BY CONSTRUCTION.

An exact sub-floor headcount cannot reach this table even if someone later
points the loader at a different environment. If you ever "improve" this by
reading the raw catalogue instead, you have moved the privacy control and you
own it. Don't.

USAGE
    python3 kb/_sync_credential_catalog.py --dry-run
    python3 kb/_sync_credential_catalog.py            # needs SUPABASE_SERVICE_KEY

The sandbox cannot reach *.supabase.co — this runs on the GitHub Actions runner
(.github/workflows/credential-catalog-sync.yml), the same shape as the other
service-key sync jobs.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import who_gives_credit  # noqa: E402
from _build_exhibits_review import clean_college  # noqa: E402

ARTIFACT = os.path.join(REPO, "credential_reference_data.js")
TABLE = "chatbox_credentials"
BATCH = 200


# ── read the published artifact ──────────────────────────────────────────────

def load_artifact(path: str = ARTIFACT) -> dict:
    """Parse the baked `window.CPL_CREDENTIAL_REFERENCE = {...};` payload."""
    with open(path, encoding="utf-8") as fh:
        src = fh.read()
    start = src.index("{")
    return json.loads(src[start:].rstrip().rstrip(";"))


def colleges_giving_credit(recs: list) -> dict:
    """{title: [colleges that give credit for it]}, by MAP's own record (kb/who_gives_credit.py).

    Never from the reference's articulation lines: until 2026-12-26 this table took them, so Sierra answered "none
    yet" for 1,457 credentials a college gives credit for. The list is the green-badge source and stays DISJOINT from
    potential_colleges: a college in the latter has NOT articulated the credential. Conflating the two is how a
    chatbot invents a route and sends someone to a counter where nobody expects them.

    Stops the sync when the record names a college for fewer titles than the reference holds lines for. That is a
    broken nightly file, and writing it would blank the colleges of every credential in the table.
    """
    giving = who_gives_credit.colleges(REPO)
    named = sum(1 for r in recs if giving.get(r["ut"]))
    lined = sum(1 for r in recs if r.get("n_articulation_lines"))
    if named < lined:
        raise SystemExit(f"FATAL: MAP's record names a college for {named} titles and the reference holds lines for "
                         f"{lined}. {who_gives_credit.RECORD} looks incomplete; nothing written.")
    return giving


_WS = re.compile(r"\s+")


def search_text_for(rec: dict, adopters: list, retired: list | None = None) -> str:
    """One lowercase haystack for trigram matching.

    Deliberately NOT a tsvector. `to_tsquery('english', 'aed:*')` parses to
    `'a':*` because Snowball strips the "-ed" — that single behaviour took the
    CPR corpus out on 2026-08-06. Credential titles are short, abbreviation-dense
    and full of proper nouns, which is precisely where stemming does damage and
    trigram similarity does not.

    Variants are included because they are how a person's phrasing reaches the
    canonical name: someone types "CA POST academy", the variant matches, the
    canonical record answers.
    """
    parts = [rec.get("ut") or ""]
    parts += [v.get("r") or "" for v in (rec.get("raw_variants") or [])]
    parts += list(retired or [])
    parts += [rec.get("issuer") or "", rec.get("trainer") or "",
              rec.get("disc_modal") or ""]
    # A couple of adopters help "who does X" style phrasings land, but the full
    # list would swamp the trigram index with college names common to hundreds
    # of credentials and blur the signal.
    parts += adopters[:3]
    return _WS.sub(" ", " ".join(p for p in parts if p)).strip().lower()


_STATEWIDE_TITLES: set | None = None


def statewide_titles() -> set:
    """Unified titles carrying a CCC-Collaborative (statewide) exhibit.

    Read from statewide_data.js — the adoption file — because it is the one MAP
    publishes the statewide exhibit in. Missing file degrades to the empty set,
    which reproduces the old behaviour rather than failing the sync.
    """
    global _STATEWIDE_TITLES
    if _STATEWIDE_TITLES is None:
        path = os.path.join(REPO, "statewide_data.js")
        titles: set = set()
        try:
            with open(path, encoding="utf-8") as fh:
                src = fh.read()
            doc = json.loads(src[src.index("{"):].rstrip().rstrip(";"))
            for e in doc.get("exhibits") or []:
                if e.get("collaborative_type") == "CCC Collaborative" and e.get("unified_title"):
                    titles.add(e["unified_title"])
        except Exception as exc:                        # noqa: BLE001 — degrade, never block
            print(f"NOTE: could not read statewide_data.js ({exc}) — "
                  "statewide flags fall back to the CER artifact alone.")
        _STATEWIDE_TITLES = titles
    return _STATEWIDE_TITLES


def retired_names(titles: set, root: str = REPO) -> dict:
    """live title -> [the old names an applied rename or a fold retire moved into it], for the titles this sync upserts.

    Sam, 2026-11-11: "Approved renames keep the old title as a search alias, so nothing students or colleges already
    use stops working." Sierra's credential search matches lower(unified_title) at tiers 1 and 3 and lower(raw variant)
    at tiers 2 and 4 (kb/supabase_chatbox_credentials.sql); no committed search function reads search_text. Until
    2026-11-12 an old name lived in this table only as its ghost row, so deleting the ghost lost the name. The names
    come from kb/credential_aliases.py load() (imported, never copied), whose keys are already each chain's end, the
    title it names now. An old name that is itself a title upserted here is skipped (it answers as itself), and so is a
    successor this sync does not upsert (a dead end adds nothing). Sorted, so a run is deterministic.
    """
    if HERE not in sys.path:
        sys.path.insert(0, HERE)
    import credential_aliases
    out = {}
    for now, olds in (credential_aliases.load(root) or {}).items():
        if now not in titles:
            continue
        names = sorted({o for o in olds if o and o not in titles and o != now})
        if names:
            out[now] = names
    return out


def spellings_in_map(root: str = REPO) -> dict:
    """title -> [its exhibits' titles as MAP spells them today], from MAP's own record (kb/exhibits_adoption.json).

    The database finds an exhibit's credential by its title's text (public.map_exhibit_credential, in
    kb/supabase_credential_volume.sql), and the college-entered variants are MAP's spellings of the day each title was
    named. So once a title's spacing was corrected in MAP, its students counted under no credential (S880: 63 exhibits
    by 2026-12-28). The daily build names a corrected title by its spacing (kb/_exhibit_title_spacing.py), so the record
    holds it under its common name, and this table carries that spelling too.
    """
    with open(os.path.join(root, who_gives_credit.RECORD), encoding="utf-8") as fh:
        record = json.load(fh)
    return {title: sorted({x[1] for x in r.get("x") or [] if x[1]}) for title, r in record["credentials"].items()}


def as_joined(title: str) -> str:
    """A title as public.map_exhibit_credential compares it, lower(btrim(title)). btrim takes spaces off and no tab."""
    return title.strip(" ").lower()


def to_row(rec: dict, generated_at: str | None, retired: list | None = None, giving: list | None = None,
           in_map: list | None = None) -> dict:
    adopters = sorted(giving or [])
    served = rec.get("students_served")
    variants = [v.get("r") for v in (rec.get("raw_variants") or []) if v.get("r")]
    have = {v.lower() for v in variants} | {(rec.get("ut") or "").lower()}
    extra = []
    for name in retired or []:
        if name.lower() not in have:
            have.add(name.lower())
            extra.append(name)
    found = {as_joined(v) for v in variants + extra + [rec.get("ut") or ""]}
    for title in in_map or []:
        if as_joined(title) not in found:
            found.add(as_joined(title))
            extra.append(title)
    return {
        "unified_title": rec.get("ut"),
        "issuer": rec.get("issuer") or None,
        "trainer": rec.get("trainer") or None,
        "discipline": rec.get("disc_modal") or None,
        "top_code": rec.get("top_modal") or None,
        "cpl_types": rec.get("cpl_types") or [],
        # UNION with the adoption file, do not trust this artifact alone.
        # credential_reference_data.js flags 84 titles statewide; statewide_data.js
        # carries 137 CCC-Collaborative exhibits, and the 54-title gap is not
        # cosmetic — Paramedic License and 53 others read as NOT statewide here
        # while the public Fact Sheet (which reads the adoption file) shows them
        # WITH their statewide credit recs. Sierra syncs from this file, so she
        # has been contradicting the Fact Sheet on 54 credentials. The KB already
        # said which file wins — cpl_memory `statewide-is-138-not-84`: "Use the
        # adoption file" — and this sync predated that note. Since S543 the
        # reference itself carries the Fact Sheet's set (152 on 2026-11-01); the
        # union still adds the CCC exhibits that publish no recommendation (10).
        "statewide": bool(rec.get("statewide")) or (rec.get("ut") in statewide_titles()),
        "ccc_rec": rec.get("ccc_rec") or None,
        "gen_rec": rec.get("gen_rec") or None,
        "has_local": bool(rec.get("has_local")),
        "adopter_colleges": adopters,
        # The reference carries a name or two as COCI sent them ("CaÃ±ada College"), and a college finds its own
        # list by its exact name, so until 2026-12-26 Cañada College missed the ones stored that way.
        "potential_colleges": [c for c in dict.fromkeys(map(clean_college, rec.get("potential_colleges") or []))
                               if c not in adopters],
        "n_articulation_lines": rec.get("n_articulation_lines") or 0,
        "eligible_credits": rec.get("eligible_credits"),
        "applied_credits": rec.get("applied_credits"),
        "transcribed_credits": rec.get("transcribed_credits"),
        "in_review_credits": rec.get("in_review_credits"),
        # Inherited from the published artifact — never recomputed here.
        "students_served": served if isinstance(served, int) else None,
        "served_suppressed": bool(rec.get("served_suppressed")),
        # The college-entered variants, then the retired names (retired_names), then the spellings MAP carries today
        # (spellings_in_map): Sierra's tiers 2 and 4 read this array, and so does public.map_exhibit_credential.
        "raw_variants": variants + extra,
        "search_text": search_text_for(rec, adopters, extra),
        "conf_title": rec.get("conf_title"),
        "curated_by": rec.get("curated_by") or None,
        "curated_at": rec.get("curated_at") or None,
        "source_generated_at": generated_at,
    }


def build_rows(doc: dict, retired: dict | None = None, giving: dict | None = None, in_map: dict | None = None) -> list:
    """One row per reference title. `retired` (title -> old names) defaults to retired_names() over this reference. A
    failure to read it adds no retired names (with a note) and still upserts every row; the ghost rows then stay, because
    kb/_chatbox_ghost_delete.py apply reads the aliases itself and holds each ghost whose successors' live
    raw_variants lack its title, or refuses outright when its own read of the aliases fails."""
    gen = doc.get("_generated_at")
    recs = [r for r in doc.get("unified_titles") or [] if r.get("ut")]
    if retired is None:
        try:
            retired = retired_names({r["ut"] for r in recs})
        except Exception as exc:                        # noqa: BLE001 — degrade, never block
            print(f"NOTE: could not read the retired names ({type(exc).__name__}: {exc}); none added.")
            retired = {}
    if giving is None:
        giving = colleges_giving_credit(recs)
    if in_map is None:
        in_map = spellings_in_map()
    rows = [to_row(r, gen, retired.get(r["ut"]), giving.get(r["ut"]), in_map.get(r["ut"])) for r in recs]
    # A duplicate title would silently drop rows on upsert; fail loudly instead.
    seen, dupes = set(), []
    for r in rows:
        if r["unified_title"] in seen:
            dupes.append(r["unified_title"])
        seen.add(r["unified_title"])
    if dupes:
        raise SystemExit(f"FATAL: duplicate unified_title(s): {dupes[:5]}")
    return rows


# ── write ────────────────────────────────────────────────────────────────────

def upsert(rows: list, url: str, key: str) -> int:
    endpoint = f"{url.rstrip('/')}/rest/v1/{TABLE}?on_conflict=unified_title"
    sent = 0
    for i in range(0, len(rows), BATCH):
        chunk = rows[i:i + BATCH]
        req = urllib.request.Request(
            endpoint,
            data=json.dumps(chunk).encode("utf-8"),
            method="POST",
            headers={
                "apikey": key,
                "Authorization": f"Bearer {key}",
                "Content-Type": "application/json",
                "Prefer": "resolution=merge-duplicates,return=minimal",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                if resp.status not in (200, 201, 204):
                    raise SystemExit(f"FATAL: batch {i}: HTTP {resp.status}")
        except urllib.error.HTTPError as exc:
            raise SystemExit(f"FATAL: batch {i}: HTTP {exc.code} {exc.read()[:400]!r}")
        sent += len(chunk)
        print(f"  upserted {sent}/{len(rows)}")
    return sent


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true",
                    help="parse + report, write nothing")
    args = ap.parse_args()

    if not os.path.exists(ARTIFACT):
        print(f"NOTE: {ARTIFACT} absent — nothing to sync (clean checkout?).")
        return 0

    doc = load_artifact()
    rows = build_rows(doc)

    statewide = sum(1 for r in rows if r["statewide"])
    with_rec = sum(1 for r in rows if r["statewide"] and r["ccc_rec"])
    adopted = sum(1 for r in rows if r["adopter_colleges"])
    suppressed = sum(1 for r in rows if r["served_suppressed"])
    exact = sum(1 for r in rows if r["students_served"] is not None)

    print(f"credentials         : {len(rows)}")
    print(f"  statewide         : {statewide} ({with_rec} carry a recommendation)")
    print(f"  with >=1 adopter  : {adopted}")
    print(f"  served suppressed : {suppressed}   exact: {exact}")
    college = sum(1 for x in doc.get("unified_titles") or [] if x.get("ut")
                  for v in (x.get("raw_variants") or []) if v.get("r"))
    print(f"  other names       : {sum(len(r['raw_variants']) for r in rows) - college} added to raw_variants "
          "(retired names, and titles as MAP spells them today)")
    print(f"  source generated  : {doc.get('_generated_at')}")

    # The route this table was built for is CRED-STD; if no credential carries a
    # statewide recommendation the sync is pointless and something upstream broke.
    if with_rec == 0:
        raise SystemExit("FATAL: no statewide credential carries a ccc_rec — "
                         "refusing to publish a catalogue that cannot answer CRED-STD")

    if args.dry_run:
        sample = next((r for r in rows if r["unified_title"] == "POST Basic Academy"), None)
        if sample:
            print("\nsample — POST Basic Academy:")
            print(f"  statewide  : {sample['statewide']}")
            print(f"  ccc_rec    : {sample['ccc_rec']}")
            print(f"  adopters   : {len(sample['adopter_colleges'])}")
            print(f"  potential  : {len(sample['potential_colleges'])}")
            print(f"  variants   : {len(sample['raw_variants'])}")
        print("\nDRY RUN — nothing written.")
        return 0

    # Same default as kb/_rekey_kb_curation_supabase.py — the workflow only has
    # to carry the service key, which is the one thing that must stay a secret.
    url = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co")
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key:
        raise SystemExit("FATAL: SUPABASE_SERVICE_KEY required")

    print(f"\nupserting into {TABLE} …")
    sent = upsert(rows, url, key)
    print(f"done — {sent} rows.")

    # A report only: the upsert never deletes, so a title the reference renamed, merged or retired stays live as a
    # ghost row. Counting them reads one column; removing them is kb/_chatbox_ghost_delete.py, a reviewed plan at a
    # time (Sam, Open Asks Sheet 183 card 6). A failed count never fails the sync.
    try:
        import _chatbox_ghost_delete as ghosts
        n = ghosts.count_ghosts(ghosts.Rest(url, key), {r["unified_title"] for r in rows})
        print(f"{n} ghost rows; run chatbox-ghost-delete" if n else "0 ghost rows")
    except Exception as exc:                            # noqa: BLE001 — a report, never a gate
        print(f"NOTE: ghost-row count skipped ({type(exc).__name__}: {exc})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
