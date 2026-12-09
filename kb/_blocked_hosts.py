#!/usr/bin/env python3
"""Hosts and paths a recheck or reader does not fetch: kb/reference/blocked_hosts.json.

Courses, 2026-12-09: today's outlines-blocked recheck (the Priority List job "Course outlines
(COR): no source found yet", Recheck Dec 9) and every recheck after it skip hosts already marked
blocked. Sam's standing rules: respect robots.txt, never get around a firewall challenge, no
automated reads of Santa Monica. Skipping a fetch never closes a hunt row (Sam, 2026-11-30).
"""
from __future__ import annotations

import json
import os
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
BLOCKED_HOSTS = os.path.join(HERE, "reference", "blocked_hosts.json")


def _entries(path: str = BLOCKED_HOSTS) -> list[dict]:
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f).get("entries") or []
    except FileNotFoundError:
        return []


def blocked_entry(url: str, path: str = BLOCKED_HOSTS) -> dict | None:
    """The listed entry that covers url, or None. An entry whose unblock_met is set covers nothing."""
    p = urllib.parse.urlparse(url if "://" in url else "https://" + url)
    host = (p.hostname or "").lower()
    upath = _norm(p.path or "/")
    for e in _entries(path):
        if e.get("unblock_met"):
            continue
        if (e.get("host") or "").lower() != host:
            continue
        exact = e.get("path_exact")
        if exact and upath.rstrip("/") != _norm(exact).rstrip("/"):
            continue   # one page only (www.cos.edu's outlines folder: the files under it answer 200)
        prefix = e.get("path_prefix")
        if prefix and not upath.startswith(_norm(prefix)):
            continue
        return e
    return None


def _norm(p: str) -> str:
    """A path compared unquoted and case-folded: SharePoint and IIS hosts (www.cos.edu) answer any case and any quoting."""
    return urllib.parse.unquote(p).casefold()
