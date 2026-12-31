"""Who issues a credential whose source names another body (kb/reference/credential_issuers.json).

A license list names the department over the board that issues the license. A certification list names the association
over its certifying body, or the company that delivers another owner's exam. That file names the issuer of each such
credential, one by one. A credential it does not list keeps the issuer its source names.

  settled(root)   the file, read: moves, from a credential's key under the source's issuer to its issuer, and
                  issuer(named, credential), the issuer to show
  parents(root)   {an issuer's name, folded: its parent organization}, from kb/reference/issuer_tags.json

Read by the credential catalog, the issuers' skills file and the Agency Issuers list, so one credential has one issuer in
all three.
"""
import html
import json
import os
import re
import unicodedata

from credential_key import credential_key

FILE = "kb/reference/credential_issuers.json"
TAGS = "kb/reference/issuer_tags.json"


def clean(name):
    """A name as a reader sees it: entities read, a zero-width space gone, one space between words."""
    return " ".join(html.unescape(name or "").replace("\u200b", "").split())


def fold(name):
    """The words of a name: no case, punctuation, accent, trademark sign or parenthetical; "&" is "and"."""
    s = re.sub(r"\([^()]*\)", " ", re.sub("[®™©]", "", clean(name)))
    s = "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))
    return " ".join(re.findall(r"[a-z0-9]+", s.casefold().replace("&", " and ")))


def _read(root, rel):
    path = os.path.join(root, rel)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


class Settled:
    def __init__(self, doc):
        self.names = list(doc.get("issuers") or {})
        self.moves = {}
        for issuer, sources in (doc.get("issuers") or {}).items():
            for named, credentials in sources.items():
                for credential in credentials:
                    key = credential_key(named, credential)
                    if self.moves.setdefault(key, issuer) != issuer:
                        raise SystemExit("two issuers for one credential in %s: %s (%s, %s)" % (FILE, credential, self.moves[key], issuer))
        for key, issuer in self.moves.items():
            if self.key(key, issuer) in self.moves:
                raise SystemExit("an issuer the source names is settled again in %s: %s, %s" % (FILE, key, issuer))
        for row in (doc.get("held") or []) + (doc.get("kept") or []):
            if credential_key(row["named"], row["credential"]) in self.moves:
                raise SystemExit("held and settled at once in %s: %s" % (FILE, row["credential"]))

    @staticmethod
    def key(key, issuer):
        """A credential's key under its issuer, from its key under the issuer its source names."""
        return credential_key(issuer, "") + key.split("|", 1)[1]

    def issuer(self, named, credential):
        return self.moves.get(credential_key(named, credential), named)


def settled(root):
    return Settled(_read(root, FILE))


def parents(root):
    return {fold(k): v for k, v in (_read(root, TAGS).get("parent_organizations") or {}).items()}
