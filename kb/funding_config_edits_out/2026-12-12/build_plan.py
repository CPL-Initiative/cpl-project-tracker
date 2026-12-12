#!/usr/bin/env python3
"""Build plan.json for #4510 PR 4: Priority 2 (noncredit) becomes Noncredit to Credit CPL Transition Support (S799).

Sam approved the #4510 plan on Dec 10, 2026, 6:36 AM PT, with his exact wording for the new Priority 2; at 5:11 PM PT
(via COBIx, on #4552) he ruled that the new Priority 2 pieces show only once the stored outcome measures
`nc_transition`, and that this config receipt lands close behind #4552 (row r-funding-p2-gated-on-published-measure-
sam-2026-12-10). #4552 merged Dec 11; the nightly builder emits `nc_transition` for every institution (0 today), so the
outcome stays at $0 until a college reports a commitment, never an advance.

Every `before` is the live value. The four text passages are rebuilt from the Dec 10 snapshot with the Dec 10 plan's
edits applied (kb/funding_config_edits_out/2026-12-10), and each is checked against the md5 the live row returned
(md5(text->>key), read 2026-12-12 ~17:50Z through the Supabase connector); the Priority 2 fields are copied from that
same read. The applier re-reads the row and refuses any path whose value moved since.

    python3 -I kb/funding_config_edits_out/2026-12-12/build_plan.py          # writes plan.json
    python3 -I kb/funding_config_edits_out/2026-12-12/build_plan.py --check  # fails if plan.json differs
"""
import copy
import hashlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PREV = os.path.join(HERE, "..", "2026-12-10")
SC = ["projects", "cpl-implementation", "scenarios", "Scenario 4"]
TX = SC + ["text"]
P2 = SC + ["ncOutcomes", "1", 1]

LIVE_MD5 = {  # md5(config #>> '{...,text,<key>}'), live, 2026-12-12 ~17:50Z (row updated_at 2026-12-12 16:06:17.326217+00)
    "mc_nc": "471dc86031ea339cd50532ce839e5a9f",
    "nc_rules": "c8cbe16f33348e2363e5a9bf782ae95f",
    "faq": "1add792b955331c4bad42f6aa3400016",
    "x_faq": "fc6b6e0486f46d593545c58d0f95ad30",
}

# ── Sam's wording (Dec 10, 2026, #4510), set as one paragraph: the card's description renders as one <p> ──────────
SAM_WORDS = ("Confirm commitment of Noncredit to Credit CPL transition support completed within the funding period, "
             "such as: develop a noncredit CPL course to include CPL exploration and/or CPL documentation to transition "
             "students to for-credit pathways; adopt a college and career exploration counseling course to include CPL "
             "exploration and/or CPL documentation; or designate a noncredit counselor or noncredit transition staff "
             "member to work directly with the CPL Lead to develop and/or facilitate CPL petitions and requests.")
NEW_TITLE = "Noncredit to Credit CPL Transition Support"
NEW_METRIC = ("The college reports each completed commitment on the transition-support report, and it counts across "
              "the funding period, December 1, 2026 to June 30, 2028. A course, a counseling course or a designated "
              "role counts once reported; other transition support counts once a Chancellor's Office reviewer "
              "confirms it. A completed commitment stays on file and is not renewed each year.")
NEW_STRATEGIES = [
    "Develop a noncredit CPL course, and build its final exam as a credit-by-exam exhibit in MAP so the course also "
    "counts toward Priority 1: noncredit courses carry no units, and the exam is what grants the credit.",
    "Adopt a college and career exploration counseling course that includes CPL exploration or CPL documentation, "
    "approved through local curriculum.",
    "Designate a noncredit counselor or transition staff member, by role and position title, to work with the CPL "
    "Lead on CPL petitions and requests.",
    "Report each completed commitment on the transition-support report, with its dates.",
]

# ── The Priority 2 fields as live (read 2026-12-12 ~17:50Z) ──────────────────────────────────────────────────────
OLD = {
    "title": "Noncredit Career Exploration and CPL Portfolio course",
    "metric_src": "nc_course",
    "unit_word": "courses",
    "description": ("Develop, adapt, or document the process to create a noncredit Career Exploration and CPL Portfolio "
                    "course designed to offer credit toward an academic pathway leading to career attainment."),
    "metric": ("Reported annually by college and evidenced by the course MAP exhibit if approved by local curriculum "
               "process."),
    "strategies": [
        "Develop the noncredit Career Exploration and CPL Portfolio course, or adapt one a college already offers, and "
        "document the development process as it moves through local curriculum approval.",
        "Write it as noncredit Workforce Preparation (CB22 J) so it can sit in a CDCP certificate: required in a "
        "short-term vocational certificate of completion, or paired as a certificate of competency leading to credit "
        "coursework.",
        "Design the portfolio to document a student's learning against specific CPL opportunities on an academic "
        "pathway leading to career attainment.",
        "Report the course annually on the attestation, and post the MAP exhibit (if applicable) once local curriculum "
        "approval is in place.",
    ],
}
NEW = {"title": NEW_TITLE, "metric_src": "nc_transition", "unit_word": "commitments", "description": SAM_WORDS,
       "metric": NEW_METRIC, "strategies": NEW_STRATEGIES}

# ── Text passages: one exact substring each, which must occur exactly once ─────────────────────────────────────
TEXT_SWAPS = {
    "mc_nc": ("and a noncredit CPL portfolio-development course.",
              "and a completed noncredit to credit CPL transition-support commitment."),
    "nc_rules": ("3. Develop, adapt, or document the development process for a noncredit Career Exploration and CPL "
                 "Portfolio course designed to offer credit toward an academic pathway leading to career attainment.",
                 "3. " + SAM_WORDS),
    "faq": ("and a Noncredit Career Exploration and CPL Portfolio course.",
            "and Noncredit to Credit CPL Transition Support."),
    "x_faq": ("and a Noncredit Career Exploration and CPL Portfolio course.",
              "and Noncredit to Credit CPL Transition Support."),
}


def md5(s):
    return hashlib.md5(s.encode("utf-8")).hexdigest()


def live_text():
    snap = json.load(open(os.path.join(PREV, "cpl_funding_config_436700c4.json"), encoding="utf-8"))
    cfg = copy.deepcopy(snap.get("config", snap))
    for e in json.load(open(os.path.join(PREV, "plan.json"), encoding="utf-8"))["edits"]:
        o = cfg
        for k in e["path"][:-1]:
            o = o[k]
        o[e["path"][-1]] = e["after"]
    o = cfg
    for k in TX:
        o = o[k]
    return o


def build():
    tx = live_text()
    edits = []
    for f in ["title", "metric_src", "unit_word", "description", "metric", "strategies"]:
        edits.append({"name": "Priority 2 (NC) " + f, "path": P2 + [f], "before": OLD[f], "after": NEW[f]})
    for k, (old, new) in TEXT_SWAPS.items():
        s = tx[k]
        if md5(s) != LIVE_MD5[k]:
            raise SystemExit("text.%s does not match the live md5; re-read before planning" % k)
        if s.count(old) != 1:
            raise SystemExit("text.%s holds the passage %d times, expected once" % (k, s.count(old)))
        edits.append({"name": "Text %s: the Priority 2 outcome's words" % k, "path": TX + [k], "before": s,
                      "after": s.replace(old, new)})
    return {
        "about": ("#4510 PR 4: the noncredit Priority 2 outcome becomes Noncredit to Credit CPL Transition Support. "
                  "The stored outcome now measures nc_transition (commitments reported on the transition-support "
                  "report, #4552), takes Sam's wording as its description, and gets four strategies; the noncredit "
                  "rules, the My CPL Funding noncredit line and both FAQs name the new outcome. Key 'course', goals, "
                  "share and the fixed target of 1 are unchanged. No dollar moves: every institution's nc_transition "
                  "reads 0 until a college reports a commitment."),
        "ruling": ("Sam Lee, Dec 10, 2026: approved the #4510 plan at 6:36 AM PT, with the exact Priority 2 wording "
                   "(the description here, set as one paragraph); at 5:11 PM PT, via COBIx on #4552, ruled the new "
                   "Priority 2 pieces show once the stored outcome measures nc_transition, and that this config "
                   "receipt (PR 4) lands close behind #4552. cpl_memory r-funding-p2-gated-on-published-measure-sam-"
                   "2026-12-10."),
        "row_id": "default",
        "cohort": "implementation-funding-s799@bot",
        "read_by_session": {"session": "SkyAvocet S799 via Supabase connector", "at": "2026-12-12T17:50Z (about)",
                            "updated_at": "2026-12-12 16:06:17.326217+00",
                            "updated_by": "implementation-funding-s791@bot",
                            "config_md5": "c8466039a78090f50a2abbbf04fc10e2", "key_md5": LIVE_MD5},
        "edits": edits,
    }


def main():
    out = os.path.join(HERE, "plan.json")
    text = json.dumps(build(), ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        if open(out, encoding="utf-8").read() != text:
            raise SystemExit("plan.json is stale: rerun build_plan.py")
        print("plan.json current")
        return
    open(out, "w", encoding="utf-8").write(text)
    print("wrote", out, len(build()["edits"]), "edits")


if __name__ == "__main__":
    main()
