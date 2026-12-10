#!/usr/bin/env python3
"""Build plan.json for #4513 PR 2: the funding page's one text update (S791).

Sam asked on Dec 10, 2026 (6:51 AM PT) for the two explainer text areas on the internal funding tab to become
one, with nothing lost; he answered every open item at 7:22 AM PT and approved going ahead at 9:19 AM PT
(COBIx's notes on issue #4513). This script derives every edit from the committed snapshot of the live row
(cpl_funding_config_436700c4.json, beside it), so each `before` is the live value byte for byte and each
`after` is a named, checked change of it. It refuses (raises) when a passage it rewrites does not hold the
words it expects, so a moved row cannot yield a plan nobody reviewed.

    python3 -I kb/funding_config_edits_out/2026-12-10/build_plan.py          # writes plan.json
    python3 -I kb/funding_config_edits_out/2026-12-10/build_plan.py --check  # fails if plan.json differs

The merged FAQ: Clarity's merged-faq.txt is not in the repo or on the issue, so the merge is built here from
the live `faq` and `x_faq` exactly as COBIx's diff table on #4513 says: every x_faq question, answer and group
name unchanged, plus the two questions only the tab's FAQ held (rewritten as Sam approved), plus the
no-noncredit-program sentence on the attestation answer, plus the reviewer-email wording on the confirmation
answer.
"""
import copy
import hashlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SNAPSHOT = "cpl_funding_config_436700c4.json"
SNAPSHOT_MD5 = "436700c44c674f80686415d2d9bd7ae0"
SC = ["projects", "cpl-implementation", "scenarios", "Scenario 4"]
TX = SC + ["text"]

# ── Sam's approved words (Dec 10, 2026, 7:22 AM PT) ──────────────────────────────────────────────────────
LEAD_Q = "Q: Where is the Noncredit CPL Lead listed?"
LEAD_A = ("The college lists its Noncredit CPL Lead in MAP as a Noncredit CPL Lead contact, and publishes the "
          "Lead on its CPL landing page. The Funding Dashboard counts a Lead it finds in MAP as meeting the "
          "noncredit condition, with no attestation needed.")
NONCREDIT_Q = "Q: What if our college doesn't offer noncredit courses?"
NONCREDIT_A = ("A college that did not claim apportionment for noncredit FTES in 2025-2026 has no noncredit "
               "share. It does not attest to a Noncredit CPL Lead, and it has no noncredit priorities to meet. "
               "Its award is all credit, earned on the credit priorities.")
# The tab FAQ's attestation sentence, in the merged wording COBIx's diff table records.
ATTEST_ADD = (" A college with no noncredit program, meaning it did not claim apportionment for noncredit FTES "
              "in 2025-2026, does not need this step and receives no noncredit CPL funding.")
# Answer 1: keep the reviewer-sent email; say a Chancellor's Office reviewer will email you.
CONFIRM_OLD = ("CPL Initiative staff review each confirmation, and it shows as complete on the dashboard once "
               "they approve it.")
CONFIRM_NEW = ("A Chancellor's Office reviewer reviews each confirmation and will email you. The confirmation "
               "shows as complete on the dashboard once the reviewer approves it.")
PART_OLD = "The CPL Initiative team will send an email response, but the confirmation counts from the day you submit it."
PART_NEW = "A Chancellor's Office reviewer will email you, but the confirmation counts from the day you submit it."
NC_OLD = "3. CPL Initiative team emails a confirmation and the priority is checked complete on the dashboard."
NC_NEW = ("3. A Chancellor's Office reviewer will email you a confirmation, and the priority is checked complete "
          "on the dashboard.")
# x_req_note keeps the public sentence and gains the tab's "within the two-year window".
REQ_OLD_TAIL = "it is scheduled to receive its full outcomes-based funding based on the timeline."
REQ_NEW_TAIL = "it is scheduled to receive its full outcomes-based funding based on the timeline within the two-year window."
EXPEND_LABEL = "Deadline to expend funding"


def md5(s):
    return hashlib.md5(s.encode("utf-8")).hexdigest()


def get(doc, path):
    for step in path:
        doc = doc[step]
    return doc


def replace_once(text, old, new, what):
    if text.count(old) != 1:
        raise SystemExit("%s: expected the words once, found %d: %r" % (what, text.count(old), old))
    return text.replace(old, new)


def block_end(paras, q_index):
    """Index just past a question's answer paragraphs (the next Q: or ## heading)."""
    i = q_index + 1
    while i < len(paras) and not (paras[i].startswith("Q:") or paras[i].startswith("## ")):
        i += 1
    return i


def merged_faq(x_faq):
    # str.split/join on a literal separator round-trips byte for byte.
    paras = x_faq.split("\n\n")
    assert "\n\n".join(paras) == x_faq

    def find(q):
        hits = [i for i, p in enumerate(paras) if p == q]
        if len(hits) != 1:
            raise SystemExit("x_faq: expected one %r, found %d" % (q, len(hits)))
        return hits[0]

    # The confirmation answer: the reviewer will email you.
    i = find("Q: How does a college confirm its participation?")
    if block_end(paras, i) != i + 2:
        raise SystemExit("x_faq: the confirmation answer is not one paragraph")
    paras[i + 1] = replace_once(paras[i + 1], CONFIRM_OLD, CONFIRM_NEW, "x_faq confirmation answer")

    # The attestation answer gains the no-noncredit-program sentence; the Lead question follows it.
    i = find("Q: What is the Noncredit CPL Lead attestation?")
    if block_end(paras, i) != i + 2:
        raise SystemExit("x_faq: the attestation answer is not one paragraph")
    if not paras[i + 1].endswith("approve the attestation."):
        raise SystemExit("x_faq: the attestation answer does not end as reviewed")
    paras[i + 1] = paras[i + 1] + ATTEST_ADD
    paras[i + 2:i + 2] = [LEAD_Q, LEAD_A]

    # The noncredit question follows "How was the funding divided between credit and noncredit?".
    i = find("Q: How was the funding divided between credit and noncredit?")
    j = block_end(paras, i)
    paras[j:j] = [NONCREDIT_Q, NONCREDIT_A]
    return "\n\n".join(paras)


def build(config):
    text = get(config, TX)
    scen = get(config, SC)
    if "text_retired" in scen or "x_about" in text:
        raise SystemExit("text_retired or x_about already exists: the row moved; re-review")
    timing = scen["timing"]
    if timing[12] != {"date": "Dec 2028", "label": EXPEND_LABEL}:
        raise SystemExit("timing[12] is not the reviewed 'Deadline to expend funding' / 'Dec 2028': %r" % timing[12])
    retired = {"faq": text["faq"], "about": text["about"], "req_after": text["req_after"]}
    edits = [
        {"name": "Archive the tab's three old passages (faq, about, req_after) as they read today",
         "path": SC + ["text_retired"], "create": True, "before": None, "after": retired},
        {"name": "Public FAQ: the merged 48 questions in 8 groups",
         "path": TX + ["x_faq"], "before": text["x_faq"], "after": merged_faq(text["x_faq"])},
        {"name": "Public Introduction: its own copy, the old about text byte for byte",
         "path": TX + ["x_about"], "create": True, "before": None, "after": text["about"]},
        {"name": "Public note under the minimum conditions: carries 'within the two-year window'",
         "path": TX + ["x_req_note"], "before": text["x_req_note"],
         "after": replace_once(text["x_req_note"], REQ_OLD_TAIL, REQ_NEW_TAIL, "x_req_note")},
        {"name": "My CPL Funding, confirm participation: a Chancellor's Office reviewer will email you",
         "path": TX + ["mc_how_part"], "before": text["mc_how_part"],
         "after": replace_once(text["mc_how_part"], PART_OLD, PART_NEW, "mc_how_part")},
        {"name": "My CPL Funding, Noncredit CPL Lead step 3: a Chancellor's Office reviewer will email you",
         "path": TX + ["mc_how_nc_coord"], "before": text["mc_how_nc_coord"],
         "after": replace_once(text["mc_how_nc_coord"], NC_OLD, NC_NEW, "mc_how_nc_coord")},
        {"name": "Timeline: Deadline to expend funding is June 30, 2028",
         "path": SC + ["timing", 12, "date"], "before": "Dec 2028", "after": "June 30, 2028"},
    ]
    return edits


def plan_for(config):
    text = get(config, TX)
    return {
        "about": ("#4513 PR 2, the funding page's one text update. Sam asked on Dec 10, 2026 (6:51 AM PT) for the "
                  "two explainer text areas on the internal funding tab to become one, with nothing lost, because "
                  "his FAQ edits went into the tab's copy and never reached the public page. This plan carries "
                  "every text change colleges will see in one write: the merged public FAQ, the Introduction's "
                  "own copy, the note under the minimum conditions, the reviewer-email wording in two My CPL "
                  "Funding passages, and the Timeline's expend date. The tab's old faq, about and req_after stay "
                  "in place and are archived whole in Scenario 4's text_retired; the code stops reading them in "
                  "PR 3. Built by build_plan.py from the snapshot beside it; merged-faq.txt was not found, so the "
                  "merged FAQ is built from live faq and x_faq per COBIx's diff table."),
        "ruling": ("Sam Lee, Dec 10, 2026: asked at 6:51 AM PT for one public text area with nothing lost; answered "
                   "at 7:22 AM PT (1: keep the reviewer-sent email and reword the passages to say a Chancellor's "
                   "Office reviewer will email you, for the FAQ, mc_how_part and mc_how_nc_coord; 2: use both "
                   "COBIx rewrites of the inserted FAQ questions, the Lead answer ending at '...with no "
                   "attestation needed.'; 3: the Timeline's 'Dec 2028' becomes June 30, 2028); set the "
                   "no-disruption rule at 7:36 AM PT (one text update colleges see once); approved going ahead at "
                   "9:19 AM PT. Relayed in COBIx's notes on issue #4513."),
        "row_id": "default",
        "cohort": "implementation-funding-s791@bot",
        "read_by_session": {
            "session": "SkyWren S791 via Supabase connector",
            "at": "2026-12-10T21:37Z (about)",
            "updated_at": "2026-12-01 18:47:42.896649+00",
            "updated_by": "Sam Lee's curator account (his Dec 1 save)",
            "config_md5": SNAPSHOT_MD5,
            "md5_how": "md5 of json.dumps(config, ensure_ascii=False, separators=(', ', ': ')), the same as md5(config::text)",
            "snapshot": SNAPSHOT,
            "key_md5": {k: md5(text[k]) for k in ("faq", "x_faq", "about", "req_after", "x_req_note",
                                                   "mc_how_part", "mc_how_nc_coord")},
        },
        "edits": build(config),
    }


def main():
    with open(os.path.join(HERE, SNAPSHOT), encoding="utf-8") as fh:
        raw = fh.read()
    if md5(raw) != SNAPSHOT_MD5:
        raise SystemExit("the snapshot's md5 is not %s" % SNAPSHOT_MD5)
    plan = plan_for(json.loads(raw))
    out = json.dumps(plan, indent=2, ensure_ascii=False) + "\n"
    target = os.path.join(HERE, "plan.json")
    if "--check" in sys.argv[1:]:
        with open(target, encoding="utf-8") as fh:
            if fh.read() != out:
                raise SystemExit("plan.json is not what build_plan.py builds from the snapshot")
        print("plan.json matches the snapshot build")
        return 0
    with open(target, "w", encoding="utf-8") as fh:
        fh.write(out)
    print("wrote plan.json: %d edits" % len(plan["edits"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
