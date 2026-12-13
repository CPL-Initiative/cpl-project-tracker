#!/usr/bin/env python3
"""A page shared by sister programs is split by section (S803n; hunt-programs-job4-item4-shared-pages).

WHY. The capture gives a shared catalog page to the program that names it most fully (page_winners()) and files each
other program page_claimed with no record: 261 Active programs on the Dec 13 census. Sam kept them in the work
(2026-12-02, item 4) and asked for the split on Dec 13 (#4453). sibling_sections() gives a program left with no page
the first page it lost that heads a section of its own, read from that section alone. The ways that goes wrong:

  * a holder's page or window moves, so a program read correctly today reads something else (the self-recall below,
    over every committed capture, with the filed sources as the oracle);
  * a program reads a sister's requirements: a heading naming another award ("Accounting AA or AS Degree", one list
    the sisters share), a heading a holder reads, or a section that runs into the next sister's;
  * a page printing one list all sisters share is split anyway.

Mutations this file turns red: dropping the `g.get("best")` guard in sibling_sections() (a holder that also lost a
page is re-read: the self-recall's wrong count rises); dropping the two-award check in sibling_section() (the "AA or
AS" fixture splits); ending a section at the text's end instead of the next sister heading (the A.S. codes ride into
the certificate's section). Pure stdlib, no network. Run from repo root.
"""
import copy
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402
import _program_requirements_pilot as P  # noqa: E402

FAILS = []


def check(ok, what):
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


def page(url, h1, text):
    return {"url": url, "h1": h1, "title": h1, "body": text, "content": text,
            "got": {"body": text, "content": text, "title": h1, "h1": h1}, "codes": C.page_codes(text)}


def assign(progs, pages, on=True):
    os.environ[C.SIBLING_SPLIT_ENV] = "1" if on else "0"
    try:
        return C.assign(copy.deepcopy(progs), pages)
    finally:
        os.environ.pop(C.SIBLING_SPLIT_ENV, None)


def codes(*cs):
    return [{"code": c} for c in cs]


START = "https://catalog.example.edu/programs/"

# ── shape (a): one page, a section per sister ─────────────────────────────────────────────────────────────────────
AS_TEXT = ("Accounting, Associate in Science Degree\nRequired courses\nACCT 101 Financial\nACCT 102 Managerial\n"
           "ACCT 103 Cost\nACCT 104 Tax\nBUS 100 Intro\nTotal 24 units\n")
COA_TEXT = ("Accounting, Certificate of Achievement\nRequired courses\nACCT 101 Financial\nACCT 102 Managerial\n"
            "ACCT 110 Payroll\nACCT 111 Bookkeeping\nTotal 14 units\n")
SHARED = page(START + "accounting-as/", "Accounting, A.S.", AS_TEXT + COA_TEXT)
acct_as = {"control_number": "10001", "title": "Accounting", "award": "A.S. Degree",
           "closed_list": codes("ACCT 101", "ACCT 102", "ACCT 103", "ACCT 104", "BUS 100")}
acct_coa = {"control_number": "10002", "title": "Accounting",
            "award": "Certificate of Achievement requiring 12S/18Q to fewer than 16S/24Q units",
            "closed_list": codes("ACCT 101", "ACCT 102", "ACCT 110", "ACCT 111")}
off = assign([acct_as, acct_coa], [SHARED], on=False)
on = assign([acct_as, acct_coa], [SHARED], on=True)
check(off["10001"]["best"]["url"] == SHARED["url"] and off["10002"]["best"] is None and off["10002"]["lost"],
      "as before: the page's label names the A.S., so the certificate loses it and is page_claimed")
check(on["10001"] == off["10001"], "the A.S. keeps the same page, text and label with the split on")
coa = on["10002"]["best"]
check(coa is not None and coa["url"] == SHARED["url"] and coa["sibling_section"]["anchor"] == "heading"
      and coa["sibling_section"]["holders"] == ["10001"],
      "the certificate takes the page's own section, naming the program that holds the page")
check(coa is not None and coa["text"].lower().startswith("accounting, certificate of achievement"),
      "its section opens at its own heading")
check(coa is not None and "ACCT 103" not in coa["text"] and "BUS 100" not in coa["text"]
      and "Associate in Science" not in coa["text"],
      "the certificate's section carries none of the A.S.'s own courses or its heading")
check(coa is not None and round(coa["coverage"], 3) == 1.0, "its section names every course on its list")

# the section ends at the next sister heading: the certificate's section first, the A.S. after it
FLIP = page(START + "accounting-as-2/", "Accounting, A.S.", COA_TEXT + AS_TEXT)
flip = assign([acct_as, acct_coa], [FLIP])
fb = flip["10002"]["best"]
check(fb is not None and "ACCT 103" not in fb["text"] and "Total 14 units" in fb["text"],
      "a section above its sister's stops at the sister's heading")

# the record: the window opens at the heading, the bare flag and the 0-100 confidence ride on it
reg = {"catalog_url": START, "catalog_year": "2026-2027", "catalog_platform": "courseleaf", "catalog_format": "html"}
prog = dict(acct_coa, shape="certificate", status="Active", load_id="x")
rec = C.source_record("Example College", prog, reg, coa, "sitemap_page")
check(rec["sibling_section_split"] is True and 0 <= rec["source"]["sibling_section"]["confidence"] <= 100
      and rec["courseleaf_lists"] == [] and "ACCT 103" not in rec["text"],
      "the filed source carries sibling_section_split, a 0-100 confidence, and no list read off the whole page")
hold = C.source_record("Example College", dict(acct_as, shape="degree", status="Active", load_id="y"), reg,
                       on["10001"]["best"], "sitemap_page")
hold_off = C.source_record("Example College", dict(acct_as, shape="degree", status="Active", load_id="y"), reg,
                           off["10001"]["best"], "sitemap_page")
check(hold == hold_off and "sibling_section_split" not in hold, "the holder's filed source is the same either way")

# ── a heading naming another award is never taken ────────────────────────────────────────────────────────────────
BOTH = page(START + "accounting-as-3/", "Accounting, A.S.",
            AS_TEXT + "Accounting\nAA or AS Degree\nACCT 101 Financial\nACCT 102 Managerial\nACCT 103 Cost\n"
            "ACCT 104 Tax\nBUS 100 Intro\n")
acct_aa = dict(acct_as, control_number="10003", award="A.A. Degree")
both = assign([acct_as, acct_aa], [BOTH])
check(both["10001"]["best"]["label"]["section_line"] == "accounting, associate in science degree"
      and both["10003"]["best"] is None
      and any("another award" in r["why"] for r in both["10003"].get("sibling_refused") or []),
      "a heading naming two awards (one list the sisters share) is refused, and the reason is recorded")
ONLY_AS = page(START + "accounting-as-4/", "Accounting, A.S.", AS_TEXT)
coa_wide = dict(acct_coa, closed_list=codes("ACCT 101", "ACCT 102", "ACCT 103"))
only = assign([acct_as, coa_wide], [ONLY_AS])
check(only["10002"]["best"] is None and only["10002"].get("sibling_refused"),
      "a certificate never takes the A.S.'s heading, though the A.S. section prints its courses")

# ── one shared list splits nothing ────────────────────────────────────────────────────────────────────────────────
ONE = page(START + "accounting-as-5/", "Accounting, A.S.",
           "Program requirements\nACCT 101 Financial\nACCT 102 Managerial\nACCT 103 Cost\nACCT 104 Tax\nBUS 100\n")
one = assign([acct_as, coa_wide], [ONE])
check(one["10002"]["best"] is None and one["10001"] == assign([acct_as, coa_wide], [ONE], on=False)["10001"],
      "a page with one list and no sister heading splits nothing")

# ── a control number anchors a section where no heading names the award ───────────────────────────────────────────
CN_TEXT = ("Accounting, Associate in Science Degree\nProgram 10001\nACCT 101\nACCT 102\nACCT 103\nACCT 104\nBUS 100\n"
           "Bookkeeping track\nProgram 10004\nACCT 101\nACCT 110\nACCT 111\nTotal 9 units\n")
CNP = page(START + "accounting-as-6/", "Accounting, A.S.", CN_TEXT)
book = {"control_number": "10004", "title": "Bookkeeping", "award": "Noncredit program",
        "closed_list": codes("ACCT 101", "ACCT 110", "ACCT 111")}
cnr = assign([acct_as, book], [CNP])
bb = (cnr.get("10004") or {}).get("best")
check(bb is not None and bb["sibling_section"]["anchor"] == "control_number" and "BUS 100" not in bb["text"]
      and bb["text"].startswith("Program 10004") and bb["sibling_section"]["confidence"] == 70,
      "a section found by its control number reads from that number to the end, never the holder's courses")

# ── self-recall over the committed captures: every filed program keeps its page and window ───────────────────────
KIND_WORDS = {"as": "Associate in Science Degree", "aa": "Associate in Arts Degree",
              "adt": "Associate in Science Degree for Transfer", "coa": "Certificate of Achievement",
              "noncredit": "Noncredit Certificate of Completion"}
right = wrong = splits = leaks = colleges = 0
base = C.COLLEGE_DIR
for slug in sorted(os.listdir(base)):
    try:
        with open(os.path.join(base, slug, "sources.json")) as f:
            srcs = json.load(f)
        with open(os.path.join(base, slug, "capture.json")) as f:
            cap = json.load(f)
    except (OSError, ValueError):
        continue
    claimed = [e for e in cap.get("page_claimed") or [] if e.get("pages")]
    filed = [s for s in srcs if (s.get("source") or {}).get("url") and s.get("method") != "page_claimed"]
    if not filed:
        continue
    colleges += 1
    lost_any = sorted({u for e in claimed for u in e["pages"]})
    on_page: dict = {}
    for s in filed:
        on_page.setdefault(s["source"]["url"], []).append(s)
    everyone, given, ranked, fake = [], {}, {}, {}
    for i, e in enumerate(claimed):
        fake[e["control_number"]] = codes(*("ZQ%s %d" % (chr(65 + i % 26) + chr(65 + i // 26 % 26), 100 + k)
                                            for k in range(4)))
    texts: dict = {}
    for url in set(on_page) | set(lost_any):
        parts = []
        holders = on_page.get(url, [])
        for s in holders[:1]:
            parts.append((s["source"]["label"] or {}).get("section_line") or "%s, %s" % (
                s["title"], KIND_WORDS.get(P.award_kind(s["award"]), s["award"])))
            parts += [c[:-3] + " " + c[-3:] if c[-3:].isdigit() else c for c in s.get("codes_found") or []]
        for e in claimed:
            if url in e["pages"]:
                parts.append("%s, %s" % (e["title"], KIND_WORDS.get(P.award_kind(e["award"]), e["award"])))
                parts += [c["code"] for c in fake[e["control_number"]]]
        for s in holders[1:]:
            parts.append((s["source"]["label"] or {}).get("section_line") or "%s, %s" % (
                s["title"], KIND_WORDS.get(P.award_kind(s["award"]), s["award"])))
            parts += [c[:-3] + " " + c[-3:] if c[-3:].isdigit() else c for c in s.get("codes_found") or []]
        texts[url] = "\n".join(parts)
    for s in filed:
        cn = s["control_number"]
        best = {"url": s["source"]["url"], "group": s["source"]["url"], "label": s["source"]["label"] or {},
                "text": texts[s["source"]["url"]], "found": {c: [0] for c in s.get("codes_found") or []},
                "coverage": s.get("coverage") or 0.0, "got": {}}
        # adversarial: a holder that also lost two pages a sister lost at its college keeps its own
        given[cn] = {"best": best, "lost": [u for u in lost_any if u != best["url"]][:2]}
        everyone.append({"control_number": cn, "title": s["title"], "award": s["award"], "closed_list": []})
    for s in filed:
        # the holder's own candidate on each page it "lost", so a pass that re-reads a holder has one to read
        cn = s["control_number"]
        hold = {"control_number": cn, "title": s["title"], "award": s["award"],
                "closed_list": codes(*(s.get("codes_found") or []))}
        ranked[cn] = []
        for url in given[cn]["lost"]:
            found = P.find_codes(texts[url], hold["closed_list"])
            ranked[cn].append(C.candidate_entry(page(url, "", texts[url]), hold, texts[url], found, "innerText",
                                                P.coverage(found, hold["closed_list"])))
    for e in claimed:
        cn = e["control_number"]
        prog = {"control_number": cn, "title": e["title"], "award": e["award"], "closed_list": fake[cn]}
        everyone.append(prog)
        cands = []
        for url in e["pages"]:
            pg = page(url, "", texts[url])
            found = P.find_codes(texts[url], prog["closed_list"])
            cands.append(C.candidate_entry(pg, prog, texts[url], found, "innerText", P.coverage(found, fake[cn])))
        ranked[cn] = cands
        given[cn] = {"best": None, "lost": list(e["pages"])}
    oracle = copy.deepcopy({cn: given[cn] for cn in given if given[cn]["best"]})
    os.environ[C.SIBLING_SPLIT_ENV] = "1"
    out = C.sibling_sections(given, ranked, everyone)
    os.environ.pop(C.SIBLING_SPLIT_ENV, None)
    for cn, was in oracle.items():
        now = out[cn]
        if now == was and now["best"]["url"] == next(s for s in filed if s["control_number"] == cn)["source"]["url"]:
            right += 1
        else:
            wrong += 1
    for e in claimed:
        b = out[e["control_number"]].get("best")
        if b:
            splits += 1
            theirs = {c for s in on_page.get(b["url"], []) for c in s.get("codes_found") or []}
            if P.find_codes(b["text"], codes(*sorted(theirs))):
                leaks += 1
print("self-recall: %d filed programs at %d colleges keep their page and window, %d do not; %d page_claimed "
      "programs split on the committed structure, %d read a holder's course" % (right, colleges, wrong, splits, leaks))
check(right > 3000 and wrong == 0, "every program filed on its own page keeps the same page and window")
check(splits > 0 and leaks == 0, "the committed structure splits some sisters, and no split reads a holder's course")

if FAILS:
    print("\n%d failed" % len(FAILS))
    sys.exit(1)
print("\nall passed")
