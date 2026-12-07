-- declared-rows: public.kb_curation 2
-- WEXP cleanup A2 (S777): remove two rows the title-matching bot saved, so two work-experience courses leave the
-- M-IDs they were merged into. Sam, Dec 7 2026, 5:52 AM PT, Subjects' chat ("as recommended, with the holds kept"):
-- "pull the CCSF Retail Floristry Work Exp course out of HORT M1106, and the Santa Barbara AJ 290 course out of
-- CRIM M1330, into WEXP". The precedent is S649's BUSI M1228 split (kb/migrations/2026-11-14_s649_busi_split_delete.sql).
-- The rows, both automerge-titlelane-v1@bot, 2026-06-13T17:47:56.243497+00:00:
--   (WEXP M10CZ, merge_into, HORT M1106)  City College of San Francisco R F 98 Retail Floristry Work Exp (CCC000626134)
--   (CRIM M10HY, merge_into, CRIM M1330)  Santa Barbara City College AJ 290 Work Exp: Admin of Justice (CCC000596981)
-- With them gone each course returns to its own stand-alone record; nothing is inserted. WEXP M10CZ is already a WEXP
-- record (Work Experience Instructors), so the CCSF course is on WEXP at once. CRIM M10HY moves to WEXP by a re-mint
-- once this row is gone (kb/_wexp_remint.py, a follow-up). American River HORT 200 stays on HORT M1106 (HORT M10KU's
-- pointer is untouched), and the two Feather River members of CRIM M1330 stay held (CRIM M10HX, CRIM M10HZ untouched).
-- One plain statement: the delete runs only when the guard holds, and a failed guard raises, so nothing is written.
-- The guard: exactly these two rows at their keys, with this value, reviewer and reviewed_at, never validated by a
-- person; and no row by a reviewer outside @bot, in merge_into, unified_title_merge_confirm or merge_dismissed, whose
-- course_id or value names WEXP M10CZ, HORT M1106, CRIM M10HY or CRIM M1330. RETURNING puts each deleted row
-- (to_jsonb) into the runner's receipt, and the runner backs the rows up first (kb_curation_backup_m<version>).
-- Privacy (Rule 10 a3): course ids and identity pointers only; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-07_s777_wexp_a2_unmerge_receipt.json
-- ROLLBACK: kb/migrations/2026-12-07_s777_wexp_a2_unmerge_rollback.sql

with target as (
  select k.* from public.kb_curation k
  where k.field = 'merge_into' and k.course_id in ('WEXP M10CZ', 'CRIM M10HY')
),
person as (
  select count(*) as n from public.kb_curation p
  where p.reviewer_email not like '%@bot'
    and p.field in ('merge_into', 'unified_title_merge_confirm', 'merge_dismissed')
    and (p.course_id in ('WEXP M10CZ', 'HORT M1106', 'CRIM M10HY', 'CRIM M1330')
         or p.value like '%WEXP M10CZ%' or p.value like '%HORT M1106%'
         or p.value like '%CRIM M10HY%' or p.value like '%CRIM M1330%')
),
guard as (
  select (select count(*) from target) = 2
     and (select count(*) from target t
          where ((t.course_id = 'WEXP M10CZ' and t.value = 'HORT M1106')
              or (t.course_id = 'CRIM M10HY' and t.value = 'CRIM M1330'))
            and t.reviewer_email = 'automerge-titlelane-v1@bot'
            and t.reviewed_at::timestamptz = '2026-06-13T17:47:56.243497+00:00'::timestamptz
            and t.validated_at is null
            and t.validated_by is null) = 2
     and (select n from person) = 0 as ok,
     (select count(*) from target) as target_rows,
     (select n from person) as person_rows
),
gone as (
  delete from public.kb_curation k
  using guard g
  where g.ok and k.field = 'merge_into' and k.course_id in ('WEXP M10CZ', 'CRIM M10HY')
  returning to_jsonb(k) as image
)
select case when g.ok and (select count(*) from gone) = 2
            then (select jsonb_agg(image) from gone)
            else ('refused by the guard: target rows ' || g.target_rows || ', person rows ' || g.person_rows
                  || ', or a row differs from the plan')::int::text::jsonb
       end as deleted
from guard g;

-- Read back: expect 0.
--   select count(*) from public.kb_curation where field = 'merge_into' and course_id in ('WEXP M10CZ', 'CRIM M10HY');
