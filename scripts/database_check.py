#!/usr/bin/env python3
"""Nightly check that the database's permissions and saves are as reviewed (Sam, 2026-12-26: mend security and privacy gaps now).

Reads public.database_check(), eight counts that are each 0 when all is well, with the service key. The run is public, so it prints how many
counts are off and never which, nor any name: a session reads that in the database with `select public.database_check();`.
Exit 0 when every count is 0, 1 when one is not, 2 when the check could not be read.
"""
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPECTED = 8


def endpoint():
    src = open(os.path.join(ROOT, "cpl_funding.js"), encoding="utf-8").read()
    return re.search(r'var SUPABASE_URL = "([^"]+)"', src).group(1)


def read(url, key):
    req = urllib.request.Request(url + "/rest/v1/rpc/database_check", data=b"{}", method="POST",
                                 headers={"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json",
                                          "User-Agent": "cpl-database-check"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.loads(r.read().decode("utf-8"))


def evaluate(got):
    """(exit code, the one line a public log may carry)."""
    counts = {k: v for k, v in (got or {}).items() if k != "checked_at"} if isinstance(got, dict) else {}
    if len(counts) != EXPECTED or not all(isinstance(v, int) and not isinstance(v, bool) for v in counts.values()):
        return 2, "The check did not answer with its %d counts, so nothing is known tonight." % EXPECTED
    off = sum(1 for v in counts.values() if v != 0)
    if off:
        return 1, "%d of %d counts need a look. A session reads which with: select public.database_check();" % (off, EXPECTED)
    return 0, "All %d counts are at zero." % EXPECTED


def main():
    key = os.environ.get("SUPABASE_SERVICE_KEY", "")
    if not key:
        print("No service key in this run, so nothing was checked.")
        return 2
    try:
        got = read(endpoint(), key)
    except Exception as e:   # the reason's kind only: a message could carry a name
        print("The database could not be read (%s)." % type(e).__name__)
        return 2
    code, line = evaluate(got)
    print(line)
    return code


if __name__ == "__main__":
    sys.exit(main())
