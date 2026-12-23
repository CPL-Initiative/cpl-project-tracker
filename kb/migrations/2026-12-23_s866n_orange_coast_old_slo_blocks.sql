-- declared-rows: public.course_outcomes 5
-- Orange Coast College course outlines (S866n, 2026-12-23): remove the five SLO blocks of the Nov 9 read
-- (42585338847) that hold a stray "." as their last outcome. Load 51266654355 (2026-12-23T06:34Z) posted the Coast
-- district's filed reads again; these five blocks had been re-parsed since Nov 9 (the "." item is gone), so their
-- fingerprints differ and the insert-only load added the corrected block beside the old one. FILM A210, KIN A247,
-- ENGL A152H, KIN A206 and KIN A284 each hold two SLO rows from that one read
-- (hunt-courses-orange-coast-five-slo-blocks-live-twice-s866n). The loader now holds such a block and names it on the
-- receipt (#5334); this file removes the five old rows already live. Nothing is inserted or updated.
-- The guard (live SELECT 2026-12-23, 09:16Z): exactly five rows hold the old ids, each an Orange Coast College
-- SLO row of read 42585338847 whose last outcome is "."; and each has its corrected row live under the paired new id,
-- same college, course, page, kind and read, whose outcomes are the old row's without that last item. A failed guard
-- raises, so nothing is deleted. The runner backs each row up first (course_outcomes_backup_m<version>) and rolls
-- back unless exactly five rows changed. No table references course_outcomes by id (no foreign key).
-- Privacy (Rule 10 a3): course rows; no student or staff detail. No person entered these rows (a queue load).
-- ROLLBACK: kb/migrations/2026-12-23_s866n_orange_coast_old_slo_blocks_rollback.sql

with pair(old_id, new_id) as (
  values (12891::bigint, 167779::bigint), (13035, 167923), (14348, 169236), (14552, 169440), (14566, 169454)
),
target as (
  select p.old_id, o.outcomes as old_outcomes, n.outcomes as new_outcomes
  from pair p
  join public.course_outcomes o on o.id = p.old_id
  join public.course_outcomes n on n.id = p.new_id
  where o.college = 'Orange Coast College' and o.read_run = 42585338847 and o.kind = 'slo'
    and n.college = o.college and n.read_run = o.read_run and n.kind = o.kind
    and n.course_code = o.course_code and n.source_url = o.source_url
),
guard as (
  select (select count(*) from target) = 5
     and (select count(*) from target t
          where t.old_outcomes -> -1 = '"."'::jsonb and t.old_outcomes - -1 = t.new_outcomes) = 5 as ok,
     (select count(*) from target) as target_rows
),
gone as (
  delete from public.course_outcomes o
  using target t, guard g
  where g.ok and o.id = t.old_id
  returning o.id
)
select case when g.ok and (select count(*) from gone) = 5
            then jsonb_build_object('deleted', (select count(*) from gone),
                                    'ids', (select jsonb_agg(id order by id) from gone))
            else ('refused by the guard: paired rows ' || g.target_rows || ' (want 5), or an old row''s last outcome '
                  || 'is not ".", or its corrected row is not the old row without it')::int::text::jsonb
       end as result
from guard g;

-- Read back: expect 0, then 5.
--   select count(*) from public.course_outcomes where id in (12891, 13035, 14348, 14552, 14566);
--   select count(*) from public.course_outcomes where id in (167779, 167923, 169236, 169440, 169454);
