"""The site's database address and public key, read from cpl_api.js, the one file that holds them.

A read that carries this key carries it on `apikey` alone: a key of this kind is not a token, so it never goes on
Authorization. Only a script that reads as a visitor does uses it; a script with a service key has its own.
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def public_api(root=ROOT):
    """(address, key) as cpl_api.js declares them, or ValueError."""
    with open(os.path.join(root, "cpl_api.js"), encoding="utf-8") as f:
        src = f.read()
    url, key = re.search(r'\burl:\s*"(https://[^"\s]+)"', src), re.search(r'\bKEY\s*=\s*"([^"\s]+)"', src)
    if not url or not key:
        raise ValueError("no address or public key in cpl_api.js")
    return url.group(1), key.group(1)
