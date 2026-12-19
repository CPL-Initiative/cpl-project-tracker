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

Mutations this file turns red (each run against the module, #4726): dropping the `g.get("best")` guard in
sibling_sections() (the self-recall through assign() reports wrongs); dropping the inside-a-holder filter or the award
check on a control-number anchor (xref2; the award line); dropping award_line_at() from a section's boundary
(unlisted_after); dropping the bare AS/AA reading (as_or_coa, as_slash_coa); dropping the `heading in used` check or
the "names more fully" check; dropping apply_sibling_split() in the confidence bar; writing sibling_sections with the
switch off; counting a split sister as the page's holder in sibling_held() or ncl_own(); and keeping a split whose
holder moved (drop_orphan_splits()). Pure stdlib, no network. Run from repo root.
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
CN_TEXT = ("Program 10004\nBookkeeping\nACCT 101\nACCT 110\nACCT 111\nTotal 9 units\n"
           "Accounting, Associate in Science Degree\nProgram 10001\nACCT 101\nACCT 102\nACCT 103\nACCT 104\nBUS 100\n")
CNP = page(START + "accounting-as-6/", "Accounting, A.S.", CN_TEXT)
book = {"control_number": "10004", "title": "Bookkeeping", "award": "Noncredit program",
        "closed_list": codes("ACCT 101", "ACCT 110", "ACCT 111")}
cnr = assign([acct_as, book], [CNP])
bb = (cnr.get("10004") or {}).get("best")
check(bb is not None and bb["sibling_section"]["anchor"] == "control_number" and "BUS 100" not in bb["text"]
      and "ACCT 102" not in bb["text"] and bb["text"].startswith("Program 10004")
      and bb["sibling_section"]["confidence"] == 70 and bb["sibling_section"]["foreign_codes"] == 0,
      "a section found by its control number runs to the holder's heading, never into the holder's courses")


def refused(out, cn, words):
    return out[cn]["best"] is None and any(words in r["why"] for r in out[cn].get("sibling_refused") or [])


# finding 1 (#4726, xref2): a control number printed inside the holder's section is a cross-reference, never a section
XREF = page(START + "accounting-as-7/", "Accounting, A.S.",
            "Accounting, Associate in Science Degree\nACCT 102\nACCT 103\nStudents may also earn Bookkeeping (10004)\n"
            "ACCT 101\nACCT 110\nACCT 111\nACCT 104\nBUS 100\nTotal\n")
check(refused(assign([acct_as, book], [XREF]), "10004", "inside a holder's section"),
      "a control number inside the holder's section is refused (xref2)")
# finding 1: the control-number line passes the award check too
XAW = page(START + "accounting-as-8/", "Accounting, A.S.",
           "Bookkeeping Certificate of Achievement 10004\nACCT 101\nACCT 110\nACCT 111\n" + AS_TEXT)
check(refused(assign([acct_as, book], [XAW]), "10004", "names another award"),
      "a control-number line naming another award than the program's is refused")

# finding 2 (unlisted_after): a section ends at any short award line, listed or not
UNL = page(START + "accounting-as-9/", "Accounting, A.S.", AS_TEXT + COA_TEXT +
           "Accounting Clerk, Certificate of Accomplishment\nACCT 120 Clerk\nACCT 121 Office\nBUS 130 Excel\n")
ub = assign([acct_as, acct_coa], [UNL])["10002"]["best"]
check(ub is not None and "ACCT 120" not in ub["text"] and "Accomplishment" not in ub["text"]
      and ub["sibling_section"]["foreign_codes"] == 0,
      "a section stops at an award heading the state does not list (unlisted_after)")

# finding 3 (as_or_coa): a bare AS beside the certificate is a second award
for name, txt in (("as_or_coa", "Accounting\nAS or Certificate of Achievement\n"),
                  ("as_slash_coa", "Accounting AS/Certificate of Achievement\n"),
                  ("a.s._or_coa", "Accounting A.S. or Certificate of Achievement\n")):
    pg = page(START + name + "/", "Accounting, A.S.", AS_TEXT + txt + "ACCT 101\nACCT 102\nACCT 110\nACCT 111\n")
    check(refused(assign([acct_as, acct_coa], [pg]), "10002", "names another award"),
          "a heading naming the A.S. beside the certificate is refused (%s)" % name)
check(C._heading_kinds(["ENGLISH AS A SECOND LANGUAGE"]) == set(),
      "a bare AS on a line set in capitals is a word, not an award")

# finding 4: a heading a sister already reads is taken; a heading another program names more fully is its
acct_coa2 = dict(acct_coa, control_number="10008")
two = assign([acct_as, acct_coa, acct_coa2], [SHARED])
check(two["10002"]["best"] is not None and refused(two, "10008", "is taken"),
      "two records of one certificate: the first splits, the second finds its heading taken")
tech = {"control_number": "10005", "title": "Accounting Technician", "award": acct_coa["award"],
        "closed_list": codes("ACCT 101", "ACCT 130", "ACCT 131", "ACCT 132")}
MISS = page(START + "accounting-as-10/", "Accounting, A.S.", AS_TEXT +
            "Accounting Technician, Certificate of Achievement\nACCT 101\nACCT 102\nACCT 110\nACCT 111\nACCT 130\n")
check(refused(assign([acct_as, acct_coa, tech], [MISS]), "10002", "more fully"),
      "a certificate never takes the heading of a longer-titled sister (oneword_missing)")

# finding 5: the confidence bar reads the flag and caps the bar at the split's confidence
import _program_confidence_bar as B  # noqa: E402
filed = {"control_number": "10002", "record": {"blocks": [], "program": {}},
         "score": {"coverage": {"pass": True, "placed": 4, "listed": 4}, "invented": {"pass": True},
                   "arithmetic": {"pass": True, "status": "equal"}}}
src = {"control_number": "10002", "title": "Accounting", "award": acct_coa["award"], "method": "sitemap_page",
       "coverage": 1.0, "source": {"url": SHARED["url"], "title": "Accounting, A.S.", "h1": "Accounting, A.S.",
                                   "label": coa["label"], "sibling_section": coa["sibling_section"]}}
res = B.assess(filed, src)
plain = B.assess(filed, dict(src, source={k: v for k, v in src["source"].items() if k != "sibling_section"}))
check(B.SIBLING_SPLIT in [f["code"] for f in res[B.FLAGS]] and res[B.BAR]["factors"].get("sibling_section") == 80
      and res[B.BAR]["value"] is not None and res[B.BAR]["value"] <= 80
      and B.SIBLING_SPLIT not in [f["code"] for f in plain[B.FLAGS]],
      "a split record shows sibling_section_split and its bar is capped at 80; a full-page read shows neither")
fc = B.from_checks({"coverage": True, "invented": True, "arithmetic": "equal"}, None, src)
check(fc is not None and B.SIBLING_SPLIT in [f["code"] for f in fc[B.FLAGS]],
      "a live row with no bar yet reads the flag from its source too")

# finding 6: with the switch off the capture account files no sibling key
import contextlib  # noqa: E402
import io  # noqa: E402
import tempfile  # noqa: E402
def account(on):
    os.environ[C.SIBLING_SPLIT_ENV] = "1" if on else "0"
    d = tempfile.mkdtemp()
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            C.finish_capture("No Such College For This Test", d, [], {}, 0.0)
        with open(os.path.join(d, "capture.json")) as f:
            return json.load(f)
    finally:
        os.environ.pop(C.SIBLING_SPLIT_ENV, None)
check("sibling_sections" not in account(False) and "sibling_sections" in account(True),
      "SIBLING_SECTION_SPLIT=0 writes the capture account without a sibling_sections key")

# the diagnostic (#4726): a refused program's lost page, as short lines naming an award word or a title word, capped
LONG = page(START + "accounting-as-11/", "Accounting, A.S.", "\n".join(
    ["Accounting line %d Certificate of Achievement" % i for i in range(40)] + ["x" * 130 + " accounting", "Biology"]))
seen = C.sibling_seen(acct_coa, LONG)
check(len(seen["seen"]) == C.SEEN_LINES and seen["lines"] == 42 and seen["seen"][0] == {
      "line": 0, "text": "Accounting line 0 Certificate of Achievement"}
      and all(len(x["text"]) < C.SEEN_WIDTH for x in seen["seen"]),
      "the diagnostic files at most 25 short lines in page order, with the page's line count")
few = C.sibling_seen(acct_coa, page(START + "x/", "", "Biology\nAccounting\nBUS 100\nAssociate in Science"))
check([x["line"] for x in few["seen"]] == [1, 3], "it keeps only lines naming a title word or an award word")

# finding 7: the page's one holder is the program the competition gave it; a move of the holder drops the sister
held, beside = C.sibling_held(on)
key = C._page_key(SHARED["url"])
check(held.get(key) == "10001" and beside.get(key) == ["10002"],
      "the held map names the holder alone and records the split sister beside it")
moved = dict(on, **{"10001": {"best": dict(on["10001"]["best"], url=START + "elsewhere/", group=START + "elsewhere/")}})
dropped = C.drop_orphan_splits(moved)
check(dropped["10002"]["best"] is None and "moved off" in dropped["10002"]["sibling_refused"][0]["why"]
      and C.drop_orphan_splits(on)["10002"]["best"] is not None,
      "a pin that moves the holder drops its sister's split; a holder in place keeps it")
recs = [C.source_record("X", dict(acct_as, shape="degree", status="Active", load_id="a"), reg, on["10001"]["best"],
                        "sitemap_page"), rec]
check(list(C.ncl_own(recs)) == ["10001"] and C.yielded_sisters(recs, {"10001": "20000"}) == [(1, "10001")]
      and C.yielded_sisters(recs, {}) == [],
      "the yield sees the holder alone, and a holder's yield takes its split sister with it")

# ── self-recall over the committed captures, through assign() and its competition ──────────────────────────────────
# Every college with page_claimed programs: its lost pages, rebuilt from the filed labels (address, title, h1) with
# each program's own heading and its filed codes, the claimed programs' lists made up so a holder's codes can be
# told from theirs. assign() runs with the split off and on, in three layouts (the holder's section before, between
# and after its claimants). The oracle is the filed capture: a holder the split-off run gives its filed page is right
# when the split-on run gives the same page and the same filed window, and wrong otherwise.
KIND_WORDS = {"as": "Associate in Science Degree", "aa": "Associate in Arts Degree",
              "adt": "Associate in Science Degree for Transfer", "coa": "Certificate of Achievement",
              "noncredit": "Noncredit Certificate of Completion"}


def spaced(code):
    return code[:-3] + " " + code[-3:] if code[-3:].isdigit() and not code[-4:-3].isdigit() else code


def heading_of(title, award, line=None):
    """The heading's lines: a filed section_line longer than one heading line was read over two adjacent lines
    (section_match joins them with a space), so it is printed as two again."""
    line = line or "%s, %s" % (title, KIND_WORDS.get(P.award_kind(award), award))
    if len(line) <= C.SECTION_LINE:
        return [line]
    cut = min((i for i, ch in enumerate(line) if ch == " "), key=lambda i: abs(i - len(line) // 2))
    return [line[:cut], line[cut + 1:]]


right = wrong = unreproduced = splits = leaks = colleges = 0
wrong_cases = []
for slug in sorted(os.listdir(C.COLLEGE_DIR)):
    try:
        with open(os.path.join(C.COLLEGE_DIR, slug, "sources.json")) as f:
            srcs = json.load(f)
        with open(os.path.join(C.COLLEGE_DIR, slug, "capture.json")) as f:
            cap = json.load(f)
    except (OSError, ValueError):
        continue
    claimed = [e for e in cap.get("page_claimed") or [] if e.get("pages")]
    lost_any = sorted({u for e in claimed for u in e["pages"]})
    holders = [s for s in srcs if (s.get("source") or {}).get("url") in lost_any and s.get("codes_found")]
    if not claimed or not holders:
        continue
    colleges += 1
    on_page = {}
    for s in holders:
        on_page.setdefault(s["source"]["url"], []).append(s)
    fake = {e["control_number"]: codes(*("ZQ%s %d" % (chr(65 + i % 26) + chr(65 + i // 26 % 26), 100 + k)
                                         for k in range(4))) for i, e in enumerate(claimed)}
    progs = [{"control_number": s["control_number"], "title": s["title"], "award": s["award"],
              "closed_list": codes(*s["codes_found"])} for s in holders]
    progs += [{"control_number": e["control_number"], "title": e["title"], "award": e["award"],
               "closed_list": fake[e["control_number"]]} for e in claimed]
    for layout in range(3):
        pages = []
        for url in lost_any:
            hs = [heading_of(s["title"], s["award"], (s["source"].get("label") or {}).get("section_line"))
                  + [spaced(c) for c in s["codes_found"]] for s in on_page.get(url, [])]
            cs = [heading_of(e["title"], e["award"]) + [c["code"] for c in fake[e["control_number"]]]
                  for e in claimed if url in e["pages"]]
            blocks = (hs + cs if layout == 0 else cs + hs if layout == 1 else
                      cs[:1] + hs + cs[1:] if len(cs) > 1 else hs[:1] + cs + hs[1:])
            lab = (on_page.get(url) or [{}])[0].get("source") or {}
            pages.append(page(url, lab.get("h1") or "", "\n".join(ln for b in blocks for ln in b)))
            pages[-1]["title"] = pages[-1]["got"]["title"] = lab.get("title") or ""
        off = assign(progs, pages, on=False)
        on_ = assign(progs, pages, on=True)
        for s in holders:
            cn = s["control_number"]
            b_off = off[cn]["best"]
            if not b_off or b_off["url"] != s["source"]["url"]:
                unreproduced += 1
                continue
            b_on = on_[cn]["best"]
            if b_on and b_on["url"] == b_off["url"] and P.text_window(b_on["text"], b_on["found"]) == \
                    P.text_window(b_off["text"], b_off["found"]) and not b_on.get("sibling_section") \
                    and not on_[cn].get("sibling_refused"):
                right += 1
            else:
                wrong += 1
                wrong_cases.append((slug, cn, layout))
        for e in claimed:
            b = on_[e["control_number"]]["best"]
            if b and b.get("sibling_section"):
                splits += 1
                theirs = {c for s in on_page.get(b["url"], []) for c in s["codes_found"]}
                if P.find_codes(b["text"], codes(*sorted(theirs))) or b["sibling_section"]["foreign_codes"]:
                    leaks += 1
print("self-recall: %d holder reads at %d colleges keep their filed page and window, %d do not %s; %d not reproduced "
      "by the rebuilt pages; %d claimed programs split, %d read a holder's course"
      % (right, colleges, wrong, wrong_cases[:5], unreproduced, splits, leaks))
check(right > 500 and wrong == 0, "every holder keeps its filed page and window with the split on, in every layout")
check(splits > 0 and leaks == 0, "the rebuilt pages split some sisters, and no split reads a holder's course")

if FAILS:
    print("\n%d failed" % len(FAILS))
    sys.exit(1)
print("\nall passed")
