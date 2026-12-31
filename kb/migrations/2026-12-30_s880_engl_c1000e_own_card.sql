-- declared-rows: public.kb_curation 1
-- ENGL C1000E gets its own card: the one row of June 12 that folds it into ENGL C1000 leaves (S880).
-- Sam, 2026-11-14, about 14:58Z: "CCN structures should be our gold standard" (sam-ccn-structures-gold-standard-2026-11-14).
-- Common course numbering keeps ENGL C1000E (with embedded support) apart from ENGL C1000, as it keeps STAT C1000E,
-- MATH C2210E and MATH C2211E, which have their cards. The row came with the June auto-merge, a batch of 5,838 that Sam
-- approved as a whole that night (docs/ccr_cluster_cleanup_lessons.md, Session 53); the November ruling is the newer one.
-- COBIx on #5856, 2026-12-30: a gap, not a rule, and a card of its own beside ENGL C1000.
-- The row: (ENGL C1000E, merge_into, ENGL C1000), automerge-v1@bot, 2026-06-12T22:47:01.69179+00:00.
-- Nothing is inserted. The next site build then makes the card from kb/reference/ccn_courses.json and the course list.
-- The guard: exactly this row, with this value, reviewer and time, never validated; no row by a person on either number
-- or naming one in a merge field; nothing folded into ENGL C1000E. Otherwise the statement raises and writes nothing.
-- Pattern: kb/migrations/2026-11-14_s652_honors_two_row_delete.sql.
-- Privacy (Rule 10 a3): a course number; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-30_s880_engl_c1000e_own_card_receipt.json
-- ROLLBACK: kb/migrations/2026-12-30_s880_engl_c1000e_own_card_rollback.sql

with target as (
  select k.* from public.kb_curation k where k.course_id = 'ENGL C1000E' and k.field = 'merge_into'
),
person as (
  select count(*) as n from public.kb_curation p
  where p.reviewer_email not like '%@bot'
    and (p.course_id in ('ENGL C1000E', 'ENGL C1000')
         or (p.field in ('merge_into', 'unified_title_merge_confirm', 'merge_dismissed') and p.value like '%ENGL C1000%'))
),
inward as (
  select count(*) as n from public.kb_curation i where i.field = 'merge_into' and i.value = 'ENGL C1000E'
),
guard as (
  select (select count(*) from target t
          where t.value = 'ENGL C1000' and t.reviewer_email = 'automerge-v1@bot'
            and t.reviewed_at::timestamptz = '2026-06-12T22:47:01.69179+00:00'::timestamptz
            and t.validated_at is null and t.validated_by is null) = 1
     and (select n from person) = 0
     and (select n from inward) = 0 as ok,
     (select count(*) from target) as target_rows,
     (select n from person) as person_rows,
     (select n from inward) as inward_rows
),
gone as (
  delete from public.kb_curation k
  using guard g
  where g.ok and k.course_id = 'ENGL C1000E' and k.field = 'merge_into' and k.reviewer_email = 'automerge-v1@bot'
  returning to_jsonb(k) as image
)
select case when g.ok and (select count(*) from gone) = 1
            then (select jsonb_agg(image) from gone)
            else ('refused by the guard: target rows ' || g.target_rows || ', person rows ' || g.person_rows
                  || ', rows pointing in ' || g.inward_rows || ', or the row differs from the plan')::int::text::jsonb
       end as deleted
from guard g;

-- Read back: expect 0.
--   select count(*) from public.kb_curation where course_id = 'ENGL C1000E' and field = 'merge_into';
