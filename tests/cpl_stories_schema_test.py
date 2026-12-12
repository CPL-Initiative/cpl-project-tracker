"""The My CPL Stories table holds no student contact data (Sam, 2026-12-12).

    python3 tests/cpl_stories_schema_test.py

Sam held the full name, email and signed release form out of the stories manager until he decides on student
data (r-story-permission-page-held-pii-team-library-sam-2026-12-12). The tab grays those fields; this test fails if
a migration ever gives cpl_stories (or its history) a column for them, drops the no-email check, or opens the
table beyond the team phrase and a reviewer sign-in. Adding such a column is a new decision of Sam's, and this test
changes with it.
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORBIDDEN = re.compile(r"(legal|full_name|first_last|surname|last_name|email|e_mail|phone|signature|sig_|"
                       r"release_file|address|birth|dob|student_id|ssn)", re.I)
failures = []


def check(label, ok, detail=""):
    print(("PASS  " if ok else "FAIL  ") + label + (("  " + detail) if detail and not ok else ""))
    if not ok:
        failures.append(label)


def table_body(sql, name):
    m = re.search(r"create table if not exists public\." + name + r" \((.*?)\n\);", sql, re.S)
    return m.group(1) if m else None


def columns(body):
    cols = []
    for line in body.split("\n"):
        m = re.match(r"\s{2}([a-z_]+)\s+(text|uuid|boolean|smallint|date|jsonb|timestamptz|bigserial|text\[\])", line)
        if m:
            cols.append(m.group(1))
    return cols


def main():
    files = sorted(glob.glob(os.path.join(ROOT, "kb", "migrations", "*cpl_stories*.sql")))
    files = [f for f in files if not f.endswith("_rollback.sql")]
    check("1: a cpl_stories migration exists", bool(files))
    sql = "\n".join(open(f, encoding="utf-8").read() for f in files)
    body = table_body(sql, "cpl_stories")
    check("2: the table is created", body is not None)
    cols = columns(body or "")
    check("3: the columns parse", len(cols) >= 20, str(cols))
    bad = [c for c in cols if FORBIDDEN.search(c) and c != "display_name"]
    check("4: no column for a full name, email, phone, signature or release form", not bad, str(bad))
    added = re.findall(r"alter table public\.cpl_stories(?:_history)? add column(?: if not exists)? ([a-z_]+)", sql, re.I)
    bad_added = [c for c in added if FORBIDDEN.search(c)]
    check("5: no later migration adds one", not bad_added, str(bad_added))
    check("6: the no-email check stands", "constraint cpl_stories_no_email check" in sql)
    check("7: display_name refuses a full surname, a Jr. or Sr. set aside",
          "regexp_replace(display_name, ',?\\s(Jr|Sr|II|III|IV)\\.?$', '')" in sql
          and "!~ '\\s[[:alpha:]''-]{2,}\\.?$'" in sql)
    gate = "public.team_pass_ok() or public.is_allowed_reviewer()"
    for pol in ("cpl_stories_read", "cpl_stories_insert", "cpl_stories_update", "cpl_stories_history_read"):
        m = re.search(r"create policy " + pol + r" on public\.\w+ for \w+\s*\n\s*(?:using|with check) \(([^;]*)\)", sql)
        check("8: " + pol + " takes the team phrase or a reviewer sign-in", bool(m) and gate in m.group(0))
    check("9: no delete policy", not re.search(r"create policy \w+ on public\.cpl_stories\w* for delete", sql))
    check("10: delete revoked from anon and authenticated",
          "revoke delete on public.cpl_stories from anon, authenticated;" in sql)
    print(f"\n{'FAIL' if failures else 'OK'}: {len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
