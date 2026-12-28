#!/usr/bin/env python3
"""curator_label.py: the plain curator label the published data files carry.

The site serves data files that say who reviewed a value, in fields such as `reviewed_by`, `by`, `curated_by` and
`validated_by`. In a file a person reads as LABEL, *a curator*: one label for every person, with no number and no
initials (r-public-pages-no-names-sam-2026-12-14). A job keeps its own account, `<lane>-s<N>@bot` or a plain word such
as `ai`, because the scripts and the pages tell a person's save from a job's by it, and a person's save is final.

In the database nothing changes, and a receipt or an undo file that a rollback reads keeps what it holds.

  label(v)      what a file holds for the account `v`: a job's account as it stands, LABEL for a person
  is_person(v)  True for LABEL and for an account that is not a job's; False for a job's and for an empty value
  mend_text(t)  free text: an account named inside it reads LABEL
  mend(doc)     a copy of a document with label() on FIELDS and mend_text() on TEXT_FIELDS; every other value stands
  same(a, b)    True when two documents are equal once each person reads LABEL: an export of the table beside its file

A script that writes one of these fields into a served file does its work with the accounts the database gave it, and
sends the whole document through mend() at the write. The daily build closes its curation sync with --apply, so a file
a quiet night leaves unwritten carries the label too. tests/curator_label_test.py lists the writers and the readers.

    python3 kb/curator_label.py            # report: the values each file would change, by field (counts only)
    python3 kb/curator_label.py --apply    # rewrite the files that need it, in place
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

LABEL = "a curator"
# The fields that hold who reviewed, saved, confirmed or validated a value.
FIELDS = frozenset(("reviewed_by", "by", "curated_by", "validated_by", "confirmed_by", "_notes_by", "reviewer"))
# The fields that hold a note whose text can name who saved it.
TEXT_FIELDS = frozenset(("_notes",))
# The served JSON files the daily build and the reviewed applies write. credential_reference_data.js is built by the
# dashboard builder, which sends its one field through label().
SERVED = (
    "kb/coci_curation.json",
    "kb/credential_merges.json",
    "kb/credential_review_overlay.json",
    "kb/credentials.json",
    "kb/discipline_canonical_subj4.json",
    "kb/unclassified_assignments.json",
    "kb/unified_titles.json",
)

JOB_SUFFIXES = ("@bot", ".bot")
JOB_WORDS = frozenset(("ai", "cobi", "automerge"))
JOB_PREFIXES = ("automerge-", "automerge_", "cobi-", "cobi_", "csr-")
# Words already in the files that name no one, some with a session beside them: "a person (in session, S705)".
NAMES_NO_ONE = (LABEL, "a person", "human-verified")
ACCOUNT_RE = re.compile(r"[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+")


def is_job(account):
    """A job's own account: `<lane>-s<N>@bot` and the like, or a plain word such as `ai`."""
    a = str(account or "").strip().lower()
    if "@" in a:
        return a.endswith(JOB_SUFFIXES)
    return a in JOB_WORDS or a.startswith(JOB_PREFIXES)


def is_person(value):
    """A person's save: LABEL in a file, or an account that is not a job's. An empty value is no one's."""
    return bool(str(value or "").strip()) and not is_job(value)


def label(account):
    """What a served file holds for `account`. An unknown account reads LABEL, so a new kind never gets through."""
    if not isinstance(account, str) or not account.strip() or is_job(account):
        return account
    if account.strip().lower().startswith(NAMES_NO_ONE):
        return mend_text(account)
    return LABEL


def mend_text(text):
    """Free text with LABEL in place of each account named inside it. A job's account stays."""
    if not isinstance(text, str):
        return text
    return ACCOUNT_RE.sub(lambda m: m.group(0) if is_job(m.group(0)) else LABEL, text)


def mend(doc, changed=None):
    """A copy of `doc` in which FIELDS and TEXT_FIELDS hold no person's account. Every other value, and the order of the
    keys, stands. `changed`, a list, collects the field name of each value that changed."""
    if isinstance(doc, list):
        return [mend(v, changed) for v in doc]
    if not isinstance(doc, dict):
        return doc
    out = {}
    for key, value in doc.items():
        rule = label if key in FIELDS else mend_text if key in TEXT_FIELDS else None
        if rule and isinstance(value, str):
            new = rule(value)
        elif rule and isinstance(value, list):
            new = [rule(v) if isinstance(v, str) else mend(v, changed) for v in value]
        else:
            new = mend(value, changed)
            rule = None
        if rule and changed is not None:
            before, after = (value, new) if isinstance(value, list) else ([value], [new])
            changed.extend(key for a, b in zip(before, after) if isinstance(a, str) and a != b)
        out[key] = new
    return out


def same(a, b):
    """True when two documents hold the same values once every person reads LABEL. For a script that rebuilds a served
    file from an export of the table, whose rows hold the accounts, and compares the two."""
    return json.dumps(mend(a), sort_keys=True) == json.dumps(mend(b), sort_keys=True)


def _dumps(doc):
    return json.dumps(doc, indent=2, ensure_ascii=False) + "\n"


def mend_file(path, write=False):
    """The field names of the values in the JSON file `path` that change (one entry a value). With `write` the file is
    rewritten in place, and only when a value changes. A file in another layout is refused, so nothing else in it moves."""
    with open(path, encoding="utf-8", newline="") as f:
        text = f.read()
    doc, changed = json.loads(text), []
    out = mend(doc, changed)
    if changed and write:
        if _dumps(doc) != text:
            raise ValueError("%s is not in the layout this script writes; it stays as it is" % os.path.basename(path))
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8", newline="") as f:
            f.write(_dumps(out))
        os.replace(tmp, path)
    return changed


def main(argv=None, root=ROOT):
    args = sys.argv[1:] if argv is None else argv
    if [a for a in args if a != "--apply"]:
        sys.exit(__doc__)
    write, failed = "--apply" in args, 0
    for rel in SERVED:
        path = os.path.join(root, rel)
        if not os.path.exists(path):
            continue
        try:
            changed = mend_file(path, write)
        except (OSError, ValueError) as e:
            print("%s: not mended (%s)" % (rel, e))
            failed = 1
            continue
        by_field = ", ".join("%s %d" % (k, changed.count(k)) for k in sorted(set(changed)))
        print("%s: %s" % (rel, "%s %s" % (by_field, "now read the label" if write else "to change") if changed
                          else "every value reads right"))
    return failed


if __name__ == "__main__":
    sys.exit(main())
