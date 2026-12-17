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

A link that fails stays in the file with its status and the date checked; nothing is dropped. A URL the catalog no
longer carries leaves the file, and the run prints how many did.

WHERE IT RUNS. Nightly on a GitHub Actions runner (.github/workflows/credential-link-check.yml; Sam, 2026-12-16):
a cloud session's proxy refused 87% of the issuers' hosts on 2026-12-03, so a session cannot run it. When more than
--max-proxy-share of the URLs a run checked come back proxy-refused, the run writes no results: it prints the count
and leaves the committed file as it is. The same holds when this machine's resolver cannot find github.com, or more
than 15% of the answers are NXDOMAIN: a resolver fault must never mark the list broken.

HOW IT ASKS. One request at a time for a host, --host-delay seconds apart, HEAD first and GET only when HEAD does not
answer 2xx, a 20 second timeout, a generic User-Agent. A host that fails to connect three times in a row is left
alone for the rest of the run.

A SLICE A NIGHT. --max-urls caps one run and --max-per-host caps one host, so the list rotates over nights
(`select`): first a 404/410 waiting for its second check, then a URL never checked, then the oldest check. A URL
checked today is not asked twice. Every URL a run leaves for a later night is counted and printed with its reason,
and keeps the record it had.

When the runner's resolver cannot be trusted, pass --doh to resolve each host over DNS-over-HTTPS.

Usage, from the repo root:
  python3 kb/_check_credential_links.py [--max-urls N] [--max-per-host N] [--host-delay S] [--deadline-minutes M]
                                        [--doh] [--workers N] [--out PATH] [--today YYYY-MM-DD] [--dry-run]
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
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "reference", "credential_link_checks.json")
UA = "Mozilla/5.0 (compatible; credential-link-check/1.0)"
TIMEOUT = 20
MAX_REDIRECTS = 10
HOST_DELAY = 2.0
HOST_FAIL_STOP = 3
CANARY_HOST = "github.com"
MAX_NXDOMAIN_SHARE = 0.15
CONNECT_FAILS = ("timeout", "error", "tls-or-protocol")
SKIP_TODAY = "already checked today"
SKIP_HOST_CAP = "over the per-host cap for one run; a later night"
SKIP_RUN_CAP = "over the run's cap; a later night"
SKIP_HOST_STOPPED = "the host failed to connect %d times in a row; left alone for the rest of the run" % HOST_FAIL_STOP
SKIP_DEADLINE = "the run's time limit came first; a later night"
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


def _follow(url, method):
    """Follow redirects by hand with one method. Returns (http, final_url, body_head, loop)."""
    seen, cur = set(), url
    for _ in range(MAX_REDIRECTS + 1):
        if cur in seen:
            return None, cur, "", True
        seen.add(cur)
        req = urllib.request.Request(cur, headers={"User-Agent": UA, "Accept": "text/html,*/*"}, method=method)
        try:
            with _OPENER.open(req, timeout=TIMEOUT) as r:
                return r.status, cur, "" if method == "HEAD" else r.read(4096).decode("utf-8", "replace"), False
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308) and e.headers.get("Location"):
                cur = urllib.parse.urljoin(cur, e.headers["Location"])
                continue
            try:
                head = "" if method == "HEAD" else e.read(4096).decode("utf-8", "replace")
            except Exception:  # noqa: BLE001
                head = ""
            return e.code, cur, head, False
    return None, cur, "", True


def head_is_enough(result):
    """A HEAD chain settles the check only when it ends on a 2xx with no loop. Many sites answer HEAD with a 403,
    a 404 or a 405 for a page GET serves, so everything else is asked again with GET before it is classified."""
    http, _final, _head, loop = result
    return not loop and http is not None and 200 <= http < 300


def fetch(url, follow=None):
    """HEAD first; GET when HEAD does not settle it, or cannot be sent. Returns (http, final_url, body_head, loop)."""
    follow = follow or _follow
    try:
        first = follow(url, "HEAD")
    except Exception:  # noqa: BLE001 -- a host that drops HEAD may still serve GET; GET's own error is the one kept
        first = None
    if first is not None and head_is_enough(first):
        return first
    return follow(url, "GET")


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


def host_of(url):
    try:
        return (urllib.parse.urlsplit(url).hostname or "").lower()
    except ValueError:
        return ""


def select(urls, prior, today, max_urls=0, max_per_host=0):
    """Tonight's slice and the count of everything left for a later night, by reason.

    Order: a 404/410 seen on an earlier day and waiting for its second check; then a URL never checked; then the
    oldest check first. Ties go by URL, so two runs on the same file pick the same slice. 0 means no cap."""
    skips, ranked = {}, []
    for u in urls:
        p = prior.get(u) or {}
        if p.get("checked_on") == today:
            skips[SKIP_TODAY] = skips.get(SKIP_TODAY, 0) + 1
            continue
        waiting = p.get("status") == "unverified" and p.get("first_404_on") and p["first_404_on"] < today
        ranked.append(((0 if waiting else 1 if not p.get("checked_on") else 2, p.get("checked_on") or "", u), u))
    ranked.sort()
    chosen, per_host = [], {}
    for _key, u in ranked:
        h = host_of(u)
        if max_per_host and per_host.get(h, 0) >= max_per_host:
            skips[SKIP_HOST_CAP] = skips.get(SKIP_HOST_CAP, 0) + 1
        elif max_urls and len(chosen) >= max_urls:
            skips[SKIP_RUN_CAP] = skips.get(SKIP_RUN_CAP, 0) + 1
        else:
            chosen.append(u)
            per_host[h] = per_host.get(h, 0) + 1
    return chosen, skips


def check_host(urls, today, prior, doh=False, delay=HOST_DELAY, deadline=None, checker=None, sleep=time.sleep,
               clock=time.monotonic):
    """One host's URLs, one at a time, `delay` seconds apart. Returns ({url: record}, {skip reason: n})."""
    checker = checker or check
    out, skips, fails = {}, {}, 0
    for i, u in enumerate(urls):
        if deadline is not None and clock() >= deadline:
            skips[SKIP_DEADLINE] = len(urls) - i
            break
        if fails >= HOST_FAIL_STOP:
            skips[SKIP_HOST_STOPPED] = len(urls) - i
            break
        if i:
            sleep(delay)
        rec = out[u] = checker(u, today, prior.get(u), doh)
        fails = fails + 1 if rec.get("http") in CONNECT_FAILS else 0
    return out, skips


def merge(urls, prior, new):
    """The file's checks after a run: every catalog URL that has a record, the new one winning. A URL not asked
    tonight keeps the record it had; one never asked has none yet. Returns (checks, n_left_the_catalog)."""
    keep = set(urls)
    checks = {u: r for u, r in prior.items() if u in keep}
    checks.update({u: r for u, r in new.items() if u in keep})
    return dict(sorted(checks.items())), sum(1 for u in prior if u not in keep)


def summarize(urls, checks, new, skips, left):
    """Counts for the whole file (`_stats`) and for this run (`_last_run`). Every catalog URL is in exactly one of
    ok, broken, unverified or never_checked."""
    total = {s: sum(1 for u in urls if (checks.get(u) or {}).get("status") == s) for s in ("ok", "broken", "unverified")}
    total["never_checked"] = sum(1 for u in urls if u not in checks)
    by_http = {}
    for r in new.values():
        k = str(r.get("http")) if r.get("status") != "ok" else "ok"
        by_http[k] = by_http.get(k, 0) + 1
    run = {s: sum(1 for r in new.values() if r["status"] == s) for s in ("ok", "broken", "unverified")}
    return ({"urls": len(urls), **total,
             "proxy_refused": sum(1 for u in urls if (checks.get(u) or {}).get("http") == "proxy-refused")},
            {"checked": len(new), **run, "not_ok_by_answer": dict(sorted(by_http.items())),
             "left_for_a_later_night": dict(sorted(skips.items())), "left_the_catalog": left})


def refuse_to_write(new, max_proxy_share=0.10, resolver_ok=True, max_nxdomain_share=MAX_NXDOMAIN_SHARE):
    """Why this run's results may not be written, or None. A run from a place that cannot see the web must never
    mark the list broken: a proxy that refuses most hosts, a resolver that cannot find a host everyone can find, or
    a share of NXDOMAIN answers no real night has."""
    n = len(new)
    if not n:
        return None
    refused = sum(1 for r in new.values() if r.get("http") == "proxy-refused")
    if refused / n > max_proxy_share:
        return f"proxy-refused share {refused / n:.1%} is above {max_proxy_share:.0%} (run it where the hosts answer)"
    if resolver_ok is not True:
        return f"this machine's resolver cannot find {CANARY_HOST}, so its NXDOMAIN answers mean nothing"
    nx = sum(1 for r in new.values() if r.get("http") == "NXDOMAIN")
    if nx / n > max_nxdomain_share:
        return f"NXDOMAIN share {nx / n:.1%} is above {max_nxdomain_share:.0%} (a resolver fault, not {nx} dead sites)"
    return None


def dump(doc):
    """One URL a line, so a night's diff is the lines that changed."""
    head = {k: v for k, v in doc.items() if k != "checks"}
    lines = ["  " + json.dumps(u, ensure_ascii=False) + ": " + json.dumps(r, ensure_ascii=False)
             for u, r in doc["checks"].items()]
    body = json.dumps(head, indent=1, ensure_ascii=False)[:-2]
    return body + ',\n "checks": {' + ("\n" + ",\n".join(lines) + "\n " if lines else "") + "}\n}\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", default=OUT)
    ap.add_argument("--doh", action="store_true", help="resolve hosts over DNS-over-HTTPS")
    ap.add_argument("--workers", type=int, default=16, help="hosts asked at once (one request at a time a host)")
    ap.add_argument("--max-urls", "--limit", dest="max_urls", type=int, default=0,
                    help="check at most N URLs this run (0: all); the rest wait for a later night")
    ap.add_argument("--max-per-host", type=int, default=0, help="check at most N URLs of one host this run (0: all)")
    ap.add_argument("--host-delay", type=float, default=HOST_DELAY, help="seconds between two requests to one host")
    ap.add_argument("--deadline-minutes", type=float, default=0, help="start no new request after M minutes (0: none)")
    ap.add_argument("--today", default=dt.datetime.now(dt.timezone.utc).date().isoformat())
    ap.add_argument("--max-proxy-share", type=float, default=0.10)
    ap.add_argument("--dry-run", action="store_true", help="print tonight's slice and its counts; ask nothing")
    args = ap.parse_args(argv)

    prior = {}
    if os.path.exists(args.out):
        prior = json.load(open(args.out, encoding="utf-8")).get("checks", {})
    urls = catalog_urls()
    chosen, skips = select(urls, prior, args.today, args.max_urls, args.max_per_host)
    by_host = {}
    for u in chosen:
        by_host.setdefault(host_of(u), []).append(u)
    print(f"{len(urls)} catalog URLs on {len(set(map(host_of, urls)))} hosts; tonight's slice: {len(chosen)} URLs "
          f"on {len(by_host)} hosts")
    if args.dry_run:
        for reason, n in sorted(skips.items()):
            print(f"  left for a later night: {n} ({reason})")
        return 0

    deadline = time.monotonic() + args.deadline_minutes * 60 if args.deadline_minutes else None
    new, lock = {}, threading.Lock()

    def one(host_urls):
        got, sk = check_host(host_urls, args.today, prior, args.doh, args.host_delay, deadline)
        with lock:
            new.update(got)
            for reason, n in sk.items():
                skips[reason] = skips.get(reason, 0) + n

    with cf.ThreadPoolExecutor(max_workers=max(1, args.workers)) as ex:
        list(ex.map(one, by_host.values()))

    checks, left = merge(urls, prior, new)
    stats, run = summarize(urls, checks, new, skips, left)
    refused = sum(1 for r in new.values() if r["http"] == "proxy-refused")
    print(f"checked {run['checked']}: {run['ok']} ok, {run['broken']} broken, {run['unverified']} unverified "
          f"({refused} proxy-refused)")
    for answer, n in run["not_ok_by_answer"].items():
        if answer != "ok":
            print(f"  not ok, answer {answer}: {n}")
    for reason, n in run["left_for_a_later_night"].items():
        print(f"  left for a later night: {n} ({reason})")
    print(f"  left the catalog, so left the file: {left}")
    print(f"the file: {stats['urls']} URLs, {stats['ok']} ok, {stats['broken']} broken, "
          f"{stats['unverified']} unverified, {stats['never_checked']} never checked")
    if len(chosen) != len(new) + sum(n for r, n in skips.items() if r in (SKIP_HOST_STOPPED, SKIP_DEADLINE)):
        print("the slice does not add up: a URL was neither checked nor counted as left")
        return 1
    why = refuse_to_write(new, args.max_proxy_share, True if args.doh else resolve_local(CANARY_HOST))
    if why:
        print(why + ": no results written; the committed file stays as it is")
        return 2
    doc = {
        "_about": ("Issuer links of kb/it_ai_credential_catalog.json, checked by kb/_check_credential_links.py, "
                   "nightly on a runner (.github/workflows/credential-link-check.yml), a slice a night. "
                   "broken: NXDOMAIN, malformed, a redirect loop, or a 404/410 on two checks a day apart. "
                   "unverified: 403, a bot challenge, 5xx, a soft 404, a first-seen 404/410 (first_404_on), "
                   "a timeout or a proxy refusal. Flag, never delete: a failing link keeps its line, with the "
                   "date it was checked. A catalog URL with no line has not been checked yet (_stats.never_checked)."),
        "_checked_on": args.today,
        "_stats": stats,
        "_last_run": {"on": args.today, **run},
        "checks": checks,
    }
    with open(args.out, "w", encoding="utf-8") as fh:
        fh.write(dump(doc))
    print(f"wrote {os.path.relpath(args.out, ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
