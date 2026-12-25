#!/usr/bin/env python3
"""No person's name in an internal note or attribution on a published page (S809, 2026-12-14).

THE RULE (Sam, 2026-12-14): public pages must not show people's names in internal notes or attributions. Role
contacts (CPL Coordinator, VPAA, dean, the fact sheet team list) and My CPL Story student names stay. The wording is
neutral and the same for every viewer: "Acted on this <date>", "Owner: CPL curator", "Waiting on a ruling",
"(ruling, <date>)", a reviewer credit reads "human-verified".

WHAT THIS GUARDS: every string a published page can render, meaning the string literals of the root-level page code
and data files (*.js, *.html), the Library's public pages, prototype/skyview.html, and the committed status files
under kb/status/ (every JSON string value). Code comments are not rendered and are not read. A string fails when it
holds "(Sam," "Sam acted," "Sam ruled," "Owner: Sam," or an @cccco.edu or @rccd.edu email, outside the role-contact
files named in ROLE_CONTACT_FILES (each with its reason).

Wired into Refresh everything, never as a stop (Sam, 2026-12-14: one stray note must not freeze every data refresh):
commons-data-main.yml runs it with --scrub on the rebuilt status files before the commit. --scrub rewrites each hit
to the neutral form in place, prints a ::notice line for each removal, and always exits 0. Only PR CI fails on a hit.

Run from repo root: python3 tests/public_pages_no_names_test.py   (--list prints every hit with its file)
Or on some files only (globs from the repo root): python3 tests/public_pages_no_names_test.py 'kb/status/*.json'
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PATTERNS = [
    ("(Sam,", re.compile(r"\(Sam,")),
    ("Sam acted", re.compile(r"\bSam acted\b")),
    ("Sam ruled", re.compile(r"\bSam ruled\b")),
    ("Owner: Sam", re.compile(r"Owner:\s*Sam\b")),
    ("Sam, <date>", re.compile(r"\bSam,\s*\d{4}-\d{2}-\d{2}")),
    ("Sam: <quote>", re.compile(r"\bSam:\s*\\?[\"\u201c]")),
    ("staff email", re.compile(r"[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)*(?:cccco|rccd)\.edu\b", re.I)),
]

# Files whose emails are role contacts a student or college is meant to reach. Names-in-notes still fail there;
# only the email pattern is let through.
ROLE_CONTACT_FILES = {
}
# Shared role mailboxes, never a person: the MAP team's inbox is how a college or student reaches the team.
ROLE_ADDRESSES = {"map@rccd.edu", "you@rccd.edu", "you@cccco.edu", "name@rccd.edu", "name@cccco.edu",  # you@, name@: form placeholders
                  "top2cip@cccco.edu"}  # the Chancellor's Office TOP to CIP mailbox (Sam, 2026-12-25: "Staff email is ok")


def published_files(only=None):
    out = []
    for pat in (only or ("*.js", "*.html", "library/**/*.html", "library/**/*.js", "prototype/skyview.html",
                         "kb/status/*.json", "kb/status/**/*.json")):
        out.extend(glob.glob(os.path.join(ROOT, pat), recursive=True))
    keep = []
    for p in sorted(set(out)):
        rel = os.path.relpath(p, ROOT)
        if rel.startswith(("node_modules", "tests")) or rel.endswith((".min.js", ".config.js")):
            continue
        keep.append(rel)
    return keep


REGEX_PREV = set("(,=:[!&|?{};+-*%<>~^") | {""}


def js_strings(src):
    """The string literals and template text of JS source, comments skipped. A small scanner, not a parser: a `/`
    after an operator or an opening bracket starts a regex literal, which is skipped whole."""
    out, i, n, prev = [], 0, len(src), ""
    while i < n:
        c = src[i]
        if c in " \t\r\n":
            i += 1
            continue
        if src.startswith("//", i):
            j = src.find("\n", i)
            i = n if j < 0 else j
            continue
        if src.startswith("/*", i):
            j = src.find("*/", i + 2)
            i = n if j < 0 else j + 2
            continue
        if c in "'\"`":
            q, j, buf = c, i + 1, []
            while j < n and src[j] != q:
                if src[j] == "\\":
                    buf.append(src[j:j + 2])
                    j += 2
                    continue
                if q == "`" and src.startswith("${", j):
                    depth, j = 1, j + 2
                    while j < n and depth:
                        depth += {"{": 1, "}": -1}.get(src[j], 0)
                        j += 1
                    buf.append(" ")
                    continue
                if q != "`" and src[j] == "\n":
                    break
                buf.append(src[j])
                j += 1
            out.append("".join(buf))
            i, prev = j + 1, "s"
            continue
        if c == "/" and prev in REGEX_PREV:
            j, cls = i + 1, False
            while j < n and src[j] != "\n":
                if src[j] == "\\":
                    j += 2
                    continue
                if src[j] == "[":
                    cls = True
                elif src[j] == "]":
                    cls = False
                elif src[j] == "/" and not cls:
                    break
                j += 1
            i, prev = j + 1, "r"
            continue
        if c.isalnum() or c in "_$":
            j = i
            while j < n and (src[j].isalnum() or src[j] in "_$"):
                j += 1
            word = src[i:j]
            prev = "" if word in ("return", "typeof", "case", "in", "of", "else", "void", "delete") else "w"
            i = j
            continue
        prev = c if c not in ")]}" else "w"
        i += 1
    return out


def html_strings(src):
    """The text of an HTML page that renders: inline scripts as JS strings, the rest with HTML comments removed."""
    out = []
    for m in re.finditer(r"<script\b[^>]*>(.*?)</script>", src, re.S | re.I):
        out.extend(js_strings(m.group(1)))
    for m in re.finditer(r"<style\b[^>]*>(.*?)</style>", src, re.S | re.I):
        out.extend(re.findall(r"content\s*:\s*(\"[^\"]*\"|'[^']*')", re.sub(r"/\*.*?\*/", " ", m.group(1), flags=re.S)))
    rest = re.sub(r"<(script|style)\b[^>]*>.*?</\1>", " ", src, flags=re.S | re.I)
    rest = re.sub(r"<!--.*?-->", " ", rest, flags=re.S)
    out.append(rest)
    return out


def json_strings(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            if k.startswith("_"):
                continue  # "_what"/"_about" notes describe the file to a maintainer and never render
            yield from json_strings(v)
    elif isinstance(o, list):
        for v in o:
            yield from json_strings(v)


def strings_of(rel):
    p = os.path.join(ROOT, rel)
    try:
        src = open(p, encoding="utf-8").read()
    except (UnicodeDecodeError, OSError):
        return []
    if rel.endswith(".json"):
        try:
            return list(json_strings(json.loads(src)))
        except ValueError:
            return []
    return html_strings(src) if rel.endswith(".html") else js_strings(src)


# The status files main's Commons job builds (CLAUDE.md: no PR commits them). A PR's copy is stale until main rebuilds
# it from the PR's fixed builders, so the full run skips them and the job checks them right after it rebuilds them.
MAIN_BUILT = {"kb/status/commons_data.json", "kb/status/priority_items.json", "kb/status/collect_hunts.json"}


def hits(only=None):
    found = []
    for rel in published_files(only):
        if only is None and (rel in MAIN_BUILT or rel.startswith("kb/status/commons_data_programs/")):
            continue
        for s in strings_of(rel):
            s = re.sub(r"/\*.*?\*/", " ", s, flags=re.S)  # a CSS comment inside an injected style string never renders
            for name, rx in PATTERNS:
                if name == "staff email" and rel in ROLE_CONTACT_FILES:
                    continue
                for m in rx.finditer(s):
                    if name == "staff email" and m.group(0).lower() in ROLE_ADDRESSES:
                        continue
                    a = max(0, m.start() - 50)
                    found.append((rel, name, s[a:m.end() + 50].replace("\n", " ")))
    return found


FAILS = []


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


def self_test():
    js = 'var a = "Acted on this 2026-12-01"; // (Sam, 2026-12-01) a comment\n/* Owner: Sam */ var r = /\\(Sam,/; var b = `x ${y} (Sam, 1)`;'
    s = js_strings(js)
    check("the scanner reads string literals and template text", "Acted on this 2026-12-01" in s and any("(Sam, 1)" in x for x in s), s)
    check("the scanner skips comments and regex literals", not any("Owner: Sam" in x or x == "\\(Sam," for x in s), s)
    check("an @rccd.edu email is caught", PATTERNS[6][1].search("write to someone@rccd.edu today") is not None)
    check("a CSS comment never renders; a CSS content string does", html_strings("<style>/* (Sam, 1) */ a::after{content:'(Sam, 2)'}</style>") [:1] == ["'(Sam, 2)'"], html_strings("<style>/* (Sam, 1) */ a::after{content:'(Sam, 2)'}</style>"))
    check("the scrub turns each hit into its neutral form",
          scrub_text("Owner: Sam (curator). Sam acted on this 2026-12-01 (Sam, 2026-12-01) x@rccd.edu map@rccd.edu")
          == "Owner: CPL curator. Acted on this 2026-12-01 (ruling, 2026-12-01) a reviewer map@rccd.edu")
    t2 = 'retired; Sam, 2026-11-17: "Why do we need it?" Sam: "When we get an API"'
    check("a dated or quoted attribution is caught and scrubbed (S812: two forms the rebuild missed)",
          all(any(rx.search(x) for _, rx in PATTERNS) for x in t2.split("? "))
          and scrub_text(t2) == 'retired; ruling, 2026-11-17: "Why do we need it?" The ruling: "When we get an API"', scrub_text(t2))
    check("a name with no date or quote is not a hit", not any(rx.search("Samantha, 2026 cohort; Sam's story") for _, rx in PATTERNS))
    check("a role word is not a hit", not any(rx.search("Owner: CPL curator. Acted on this 2026-12-01 (ruling, 2026-12-01)") for _, rx in PATTERNS))


SCRUB = [
    (re.compile(r"\(Sam,\s*"), "(ruling, "),
    (re.compile(r"\bSam acted\b"), "Acted"),
    (re.compile(r"\bSam ruled\b"), "A ruling held"),
    (re.compile(r"Owner:\s*Sam\b(?:\s*\(curator\))?"), "Owner: CPL curator"),
    (re.compile(r"\bSam,\s*(?=\d{4}-\d{2}-\d{2})"), "ruling, "),
    (re.compile(r"\bSam:\s*(?=\\?[\"\u201c])"), "The ruling: "),
]


def scrub_text(t):
    for rx, rep in SCRUB:
        t = rx.sub(rep, t)
    return PATTERNS[6][1].sub(lambda m: m.group(0) if m.group(0).lower() in ROLE_ADDRESSES else "a reviewer", t)


def scrub(only):
    """Rewrite every hit in the given JSON files to its neutral form, log each removal, never fail."""
    n = 0
    for rel in published_files(only):
        if not rel.endswith(".json"):
            continue
        p = os.path.join(ROOT, rel)
        try:
            raw = open(p, encoding="utf-8").read()
            doc = json.loads(raw)
        except (OSError, ValueError):
            continue
        changed = []

        def walk(o):
            if isinstance(o, dict):
                return {k: (v if k.startswith("_") else walk(v)) for k, v in o.items()}
            if isinstance(o, list):
                return [walk(v) for v in o]
            if isinstance(o, str):
                t = scrub_text(o)
                if t != o:
                    changed.append((o, t))
                return t
            return o
        new = walk(doc)
        if changed:
            indent = 2 if raw.lstrip().startswith("{\n") or "\n  " in raw[:200] else None
            open(p, "w", encoding="utf-8").write(json.dumps(new, indent=indent, ensure_ascii=False) + ("\n" if raw.endswith("\n") else ""))
            for o, t in changed:
                n += 1
                print("::notice title=Name removed from %s::%s  ->  %s" % (rel, o[:160].replace("\n", " "), t[:160].replace("\n", " ")))
    print("names check: %d attribution(s) removed" % n)
    return 0


def main():
    if "--scrub" in sys.argv:
        sys.exit(scrub([a for a in sys.argv[1:] if not a.startswith("--")] or ["kb/status/*.json"]))
    self_test()
    only = [a for a in sys.argv[1:] if not a.startswith("--")] or None
    found = hits(only)
    if "--list" in sys.argv:
        for h in found:
            print("  %s [%s] %s" % h)
    by_file = {}
    for rel, name, _ in found:
        by_file.setdefault(rel, set()).add(name)
    check("no published string holds a name in a note or attribution, or a staff email outside the role-contact files (%d hits)" % len(found),
          not found, {k: sorted(v) for k, v in list(by_file.items())[:20]})
    print("all passed" if not FAILS else "%d failed" % len(FAILS))
    sys.exit(1 if FAILS else 0)


if __name__ == "__main__":
    main()
