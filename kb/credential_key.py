"""The key of a credential in the issuers' skills file (library/adopt/credential_skills.json): its issuer and its name,
each folded. credential_key.js is the pages' twin, and tests/credential_key.test.js holds the two to one answer."""
from __future__ import annotations

import re


def fold(s) -> str:
    """Lower case, "&" read as "and", the marks dropped, every other run outside a-z 0-9 + # read as one space."""
    s = re.sub("[\u00ae\u2122\u00a9]", "", str(s or "").lower().replace("&", "and"))
    return re.sub(r"[^a-z0-9+#]+", " ", s).strip()


def credential_key(issuer, name) -> str:
    return fold(issuer) + "|" + fold(name)
