"""The key of a credential in the issuers' skills file (library/adopt/credential_skills.json): its issuer and its name,
each folded. credential_key.js is the pages' twin, and tests/credential_key.test.js holds the two to one answer.

A credential the catalog spells another way, or under another issuer, finds its skills through an alias. skill_aliases() reads
them for the one script that joins them, kb/_build_credential_skills_panel.py, so a page still asks for one key."""
from __future__ import annotations

import json
import os
import re

ALIASES = "kb/reference/credential_skills_aliases.json"


def fold(s) -> str:
    """Lower case, "&" read as "and", the marks dropped, every other run outside a-z 0-9 + # read as one space."""
    s = re.sub("[\u00ae\u2122\u00a9]", "", str(s or "").lower().replace("&", "and"))
    return re.sub(r"[^a-z0-9+#]+", " ", s).strip()


def credential_key(issuer, name) -> str:
    return fold(issuer) + "|" + fold(name)


def skill_aliases(root) -> dict:
    """{a credential's key: its alias}, one alias a credential: the issuer and the name the catalog prints, and under
    skills_under the key that holds its skills."""
    with open(os.path.join(root, ALIASES), encoding="utf-8") as f:
        rows = json.load(f)["aliases"]
    out = {}
    for row in rows:
        if out.setdefault(credential_key(row["issuer"], row["name"]), row) is not row:
            raise SystemExit("two aliases for one credential in %s: %s (%s)" % (ALIASES, row["name"], row["issuer"]))
    return out
