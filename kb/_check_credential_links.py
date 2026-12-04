#!/usr/bin/env python3
"""_check_credential_links.py — flag broken issuer links in the industry credential catalog; never delete one.

Reads every `url` in kb/it_ai_credential_catalog.json (and each Credential Engine top-50 `subject_webpage`) and
writes kb/reference/credential_link_checks.json:

  {url: {status: ok|broken|unverified, http, final_url, checked_on[, first_404_on][, note]}}

  broken      NXDOMAIN; a malformed URL; a redirect loop; or a 404/410 seen on two checks a day apart (the
              first one is recorded as unverified with first_404_on, so the next day's run can confirm it).
  unverified  a 403, a 429, a bot challenge or a 5xx, never broken; a 200 that lands on the site's home page
              from a deeper path (a soft 404); a first-seen 404/410; a timeout; and a request the agent proxy
              refused (http "proxy-refused": the proxy's answer, not the site's).
  ok          a 2xx or 3xx chain that ends on the page asked for, or a deeper one.

kb/_build_adopt_page.py reads the file: a broken URL keeps `u` on its card and gains lk: "broken" and lc (the date
checked); library/adopt/adopt.js then shows "The issuer's page (not found when checked on <date>)" with no link.

Run it by hand and commit the result; it is not a CI network step. When the runner's resolver cannot be trusted,
pass --doh to resolve each host over DNS-over-HTTPS. When more than --max-proxy-share of the URLs come back
proxy-refused (a sandbox whose proxy blocks most hosts), the run writes no results: it prints the count and leaves
the committed file as it is.

Usage, from the repo root:
  python3 kb/_check_credential_links.py [--doh] [--workers N] [--limit N] [--out PATH] [--today YYYY-MM-DD]
"""
import argparse
import concurrent.futures as cf
import datetime as dt
import http.client
import json
import os
import re
import socket
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "reference", "credential_link_checks.json")
UA = "Mozilla/5.0 (compatible; credential-link-check/1.0)"
TIMEOUT = 20
MAX_REDIRECTS = 10
CHALLENGE = re.compile(r"just a moment|attention required|captcha|cf-chl|are you a robot|access denied", re.I)


def catalog_urls(root=ROOT):
    urls = set()
    path = os.path.join(root, "kb", "it_ai_credential_catalog.json")
    if os.path.exists(path):
        for r in json.load(open(path, encoding="utf-8")).get("credentials", []):
            if r.get("url"):
                urls.add(r["url"].strip())
    top = os.path.join(root, "kb", "reference", "credential_engine_top50.json")
    if os.path.exists(top):
        for t in json.load(open(top, encoding="utf-8")).get("credentials", []):
            if t.get("subject_webpage"):
                urls.add(t["subject_webpage"].strip())
    return sorted(urls)


def malformed(url):
    try:
        p = urllib.parse.urlsplit(url)
    except ValueError:
        return True
    return p.scheme not in ("http", "https") or not p.hostname or " " in url or "." not in p.hostname


def resolve_doh(host):
    """True, False (NXDOMAIN) or None (unknown) from Cloudflare's DNS-over-HTTPS JSON API."""
    q = "https://cloudflare-dns.com/dns-query?" + urllib.parse.urlencode({"name": host, "type": "A"})
    req = urllib.request.Request(q, headers={"Accept": "application/dns-json", "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            body = json.load(r)
    except Exception:  # noqa: BLE001 -- an unreachable resolver is "unknown", never NXDOMAIN
        return None
    if body.get("Status") == 3:
        return False
    return True if body.get("Status") == 0 else None


def resolve_local(host):
    try:
        socket.getaddrinfo(host, 443)
        return True
    except socket.gaierror as e:
        return False if e.errno in (socket.EAI_NONAME, getattr(socket, "EAI_NODATA", -5)) else None
    except OSError:
        return None


def proxy_refused(err):
    text = str(err)
    return "Tunnel connection failed" in text or "agent-proxy" in text or "agent proxy" in text


def is_home(url):
    p = urllib.parse.urlsplit(url)
    return p.path in ("", "/") and not p.query


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


_OPENER = urllib.request.build_opener(_NoRedirect)


def fetch(url):
    """Follow redirects by hand. Returns (http, final_url, body_head, loop)."""
    seen, cur = set(), url
    for _ in range(MAX_REDIRECTS + 1):
        if cur in seen:
            return None, cur, "", True
        seen.add(cur)
        req = urllib.request.Request(cur, headers={"User-Agent": UA, "Accept": "text/html,*/*"})
        try:
            with _OPENER.open(req, timeout=TIMEOUT) as r:
                return r.status, cur, r.read(4096).decode("utf-8", "replace"), False
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308) and e.headers.get("Location"):
                cur = urllib.parse.urljoin(cur, e.headers["Location"])
                continue
            try:
                head = e.read(4096).decode("utf-8", "replace")
            except Exception:  # noqa: BLE001
                head = ""
            return e.code, cur, head, False
    return None, cur, "", True


def check(url, today, prior, doh=False):
    rec = {"checked_on": today, "http": None, "final_url": None}
    if malformed(url):
        return {**rec, "status": "broken", "note": "malformed URL"}
    host = urllib.parse.urlsplit(url).hostname
    try:
        http, final, head, loop = fetch(url)
    except Exception as e:  # noqa: BLE001
        if proxy_refused(e):
            return {**rec, "status": "unverified", "http": "proxy-refused"}
        found = resolve_doh(host) if doh else resolve_local(host)
        if found is False:
            return {**rec, "status": "broken", "http": "NXDOMAIN"}
        reason = getattr(e, "reason", e)
        if isinstance(reason, (socket.timeout, TimeoutError)) or "timed out" in str(e):
            return {**rec, "status": "unverified", "http": "timeout"}
        if isinstance(reason, ssl.SSLError) or isinstance(e, (ssl.SSLError, http_client_errors())):
            return {**rec, "status": "unverified", "http": "tls-or-protocol", "note": str(e)[:120]}
        return {**rec, "status": "unverified", "http": "error", "note": str(e)[:120]}
    rec["http"], rec["final_url"] = http, final
    if loop:
        return {**rec, "status": "broken", "note": "redirect loop"}
    if http in (404, 410):
        first = (prior or {}).get("first_404_on")
        if first and first < today:
            return {**rec, "status": "broken", "first_404_on": first}
        return {**rec, "status": "unverified", "first_404_on": first or today}
    if http in (403, 429) or (http or 0) >= 500 or CHALLENGE.search(head or ""):
        return {**rec, "status": "unverified"}
    if 200 <= (http or 0) < 400:
        if is_home(final) and not is_home(url):
            return {**rec, "status": "unverified", "note": "soft 404: lands on the home page"}
        return {**rec, "status": "ok"}
    return {**rec, "status": "unverified"}


def http_client_errors():
    return (http.client.HTTPException, ConnectionError)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", default=OUT)
    ap.add_argument("--doh", action="store_true", help="resolve hosts over DNS-over-HTTPS")
    ap.add_argument("--workers", type=int, default=16)
    ap.add_argument("--limit", type=int, default=0, help="check only the first N URLs (a trial)")
    ap.add_argument("--today", default=dt.datetime.now(dt.timezone.utc).date().isoformat())
    ap.add_argument("--max-proxy-share", type=float, default=0.10)
    args = ap.parse_args(argv)

    prior = {}
    if os.path.exists(args.out):
        prior = json.load(open(args.out, encoding="utf-8")).get("checks", {})
    urls = catalog_urls()
    if args.limit:
        urls = urls[:args.limit]
    out = {}
    with cf.ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = {ex.submit(check, u, args.today, prior.get(u), args.doh): u for u in urls}
        for f in cf.as_completed(futs):
            out[futs[f]] = f.result()
    counts = {s: sum(1 for r in out.values() if r["status"] == s) for s in ("ok", "broken", "unverified")}
    refused = sum(1 for r in out.values() if r["http"] == "proxy-refused")
    print(f"{len(urls)} URLs: {counts['ok']} ok, {counts['broken']} broken, {counts['unverified']} unverified "
          f"({refused} proxy-refused)")
    if urls and refused / len(urls) > args.max_proxy_share:
        print(f"proxy-refused share {refused / len(urls):.1%} is above {args.max_proxy_share:.0%}: "
              f"no results written; run it where the proxy lets the issuers' hosts through")
        return 2
    doc = {
        "_about": ("Issuer links of kb/it_ai_credential_catalog.json, checked by kb/_check_credential_links.py. "
                   "broken: NXDOMAIN, malformed, a redirect loop, or a 404/410 on two checks a day apart. "
                   "unverified: 403, a bot challenge, 5xx, a soft 404, a first-seen 404/410 (first_404_on), "
                   "or a proxy refusal. Flag, never delete."),
        "_checked_on": args.today,
        "_stats": {"urls": len(urls), **counts, "proxy_refused": refused},
        "checks": dict(sorted(out.items())),
    }
    with open(args.out, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {os.path.relpath(args.out, ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
