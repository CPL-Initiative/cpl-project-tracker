"""The My CPL Stories table holds no student contact data (Sam, 2026-12-12).

    python3 tests/cpl_stories_schema_test.py

Sam held the full name, email and signed release form out of the stories manager until he decides on student
data (r-story-permission-page-held-pii-team-library-sam-2026-12-12). The tab grays those fields; this test fails if
a migration ever gives cpl_stories (or its history) a column for them, drops the no-email check, or opens the
table beyond the team phrase and a reviewer sign-in. Adding such a column is a new decision of Sam's, and this test
changes with it.

S802 (2026-12-13) adds two columns, photos (additional photos: bucket paths and where each came from) and show_logo
(the college logo below the story); checks 11-14 hold their shape. S809 (2026-12-14) adds display_order (the order
the stories appear in); checks 15-17. S839 (2026-12-18) adds organization, audiences and the audience list
cpl_story_audiences (items F and G); checks 18-23.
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
    # S802 (Sam, 2026-12-13): additional photos and the college logo choice, added re-runnably, and the tab's own
    # tolerance of their absence rests on their defaults.
    s802 = os.path.join(ROOT, "kb", "migrations", "2026-12-13_s802_cpl_stories_photos_logo.sql")
    s802_sql = open(s802, encoding="utf-8").read() if os.path.exists(s802) else ""
    check("11: photos is added re-runnably as a jsonb array defaulting to []",
          "alter table public.cpl_stories add column if not exists photos jsonb not null default '[]'::jsonb;" in s802_sql
          and "check (jsonb_typeof(photos) = 'array')" in s802_sql)
    check("12: show_logo is added re-runnably as a boolean defaulting to false",
          "alter table public.cpl_stories add column if not exists show_logo boolean not null default false;" in s802_sql)
    check("13: the photos array holds no email address", "photos::text !~*" in s802_sql)
    check("14: the S802 migration has its rollback",
          os.path.exists(s802.replace(".sql", "_rollback.sql")))
    # S809 (Sam, 2026-12-14): the order the stories appear in, a positive whole number or none.
    s809 = os.path.join(ROOT, "kb", "migrations", "2026-12-14_s809_cpl_stories_display_order.sql")
    s809_sql = open(s809, encoding="utf-8").read() if os.path.exists(s809) else ""
    check("15: display_order is added re-runnably as a nullable integer, no default",
          "alter table public.cpl_stories add column if not exists display_order integer;" in s809_sql)
    check("16: display_order is a positive whole number or none",
          "check (display_order is null or display_order > 0)" in s809_sql)
    check("17: the S809 migration has its rollback", os.path.exists(s809.replace(".sql", "_rollback.sql")))
    # S839 (items F and G, 2026-12-18): one organization per story, CPL Initiative by default; several audiences; the
    # audience list Sam grows, read and added to under the same gate, never updated or deleted from the tab.
    s839 = os.path.join(ROOT, "kb", "migrations", "2026-12-18_s839_cpl_stories_org_audience.sql")
    s839_sql = open(s839, encoding="utf-8").read() if os.path.exists(s839) else ""
    check("18: organization is added re-runnably, not null, defaulting to CPL Initiative",
          "alter table public.cpl_stories add column if not exists organization text not null default 'CPL Initiative';" in s839_sql)
    check("19: audiences is added re-runnably as a text array defaulting to empty",
          "alter table public.cpl_stories add column if not exists audiences text[] not null default '{}';" in s839_sql)
    check("20: the audience list takes the team phrase or a reviewer sign-in to read and to add",
          all(re.search(r"create policy " + p + r" on public\.cpl_story_audiences for \w+\s*\n\s*(?:using|with check) \(" +
                        re.escape(gate), s839_sql) for p in ("cpl_story_audiences_read", "cpl_story_audiences_insert")))
    check("21: no update or delete policy on the audience list, and both revoked",
          not re.search(r"create policy \w+ on public\.cpl_story_audiences for (update|delete|all)", s839_sql)
          and "revoke update, delete on public.cpl_story_audiences from anon, authenticated;" in s839_sql)
    # The seed is its own file: a file that creates a table does not also write to it (the runner's nets).
    seed_sql = open(os.path.join(os.path.dirname(s839), "2026-12-18_s839_cpl_story_audiences_seed.sql")).read()
    check("22: the eight audiences are seeded add-only, in their own declared file",
          len(re.findall(r"^  \('[a-z0-9-]+', '[^']+', \d+, 'cpl-stories-s839@bot'\)", seed_sql, re.M)) == 8
          and "on conflict (slug) do nothing;" in seed_sql
          and "-- declared-rows: public.cpl_story_audiences 8" in seed_sql
          and "insert into" not in s839_sql.lower()
          and os.path.exists(os.path.join(os.path.dirname(s839), "2026-12-18_s839_cpl_story_audiences_seed_rollback.sql")))
    check("23: the S839 migration has its rollback", os.path.exists(s839.replace(".sql", "_rollback.sql")))
    # S839 (Sam, 2026-12-18, r-stories-per-view-crop-sam-2026-12-18): a crop for each view, an object keyed by view,
    # added re-runnably with a constant default; nothing dropped.
    crops = os.path.join(ROOT, "kb", "migrations", "2026-12-18_s839_cpl_stories_crops.sql")
    crops_sql = open(crops, encoding="utf-8").read() if os.path.exists(crops) else ""
    check("24: crops is added re-runnably as a jsonb object, '{}' by default",
          "alter table public.cpl_stories add column if not exists crops jsonb not null default '{}'::jsonb;" in crops_sql
          and "check (jsonb_typeof(crops) = 'object')" in crops_sql)
    check("25: the crops object holds no email address", "crops::text !~*" in crops_sql)
    check("26: the crops migration drops nothing and writes no row",
          not re.search(r"^\s*(drop (column|table)|insert|update|delete)\b", crops_sql, re.I | re.M))
    check("27: the crops migration has its rollback", os.path.exists(crops.replace(".sql", "_rollback.sql")))
    print(f"\n{'FAIL' if failures else 'OK'}: {len(failures)} failure(s)")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
