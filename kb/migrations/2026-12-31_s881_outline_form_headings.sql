-- declared-rows: public.course_outcomes 14
-- Santa Ana and Santiago Canyon colleges: the outline form's own headings leave 12 lists, and HSENG 065 gets its two real lines (S881).
-- The Rancho Santiago district's form prints the names of its core competencies ("1. Communication Skills:", "A. Reading and Writing")
-- between the outcomes, each on a line of its own. 86 such lines stood as outcomes in these lists: Santa Ana College, 4 objective lists and 1 SLO list; Santiago Canyon College, 5 objective lists and 2 SLO lists.
-- Santa Ana's HSENG 065 prints one list of 10 lines under both headings, 8 of them names, so neither list had loaded. Both load here.
-- "Fix a wrong rule at its source" (CLAUDE.md): kb/_course_outcomes_headings.py drops such a line from now on, at this host alone.
-- No word of an outcome changes: `places` names the lines that leave a list, counted from 0. Nothing comes from the site: the lists are the live rows' own, and
-- the two new rows are what the loader files from the committed read 53089138021.
-- Written from the live rows of 2027-01-01T05:38:44.294331+00:00; rows md5 a7e309c23c9e50b329f2de969c41d035.
-- The guard: each row is found by id and must still hold the list as it was read, each new list must hash to its planned fingerprint, and HSENG 065 must still
-- hold no list. All 14 rows or nothing.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-31_s881_outline_form_headings_receipt.json
-- ROLLBACK: kb/migrations/2026-12-31_s881_outline_form_headings_rollback.sql

with plan(id, college, course_code, kind, places, from_fp, to_fp) as (values
  (8210, 'Santa Ana College', 'HSRDG 089', 'slo', array[0, 1, 3, 5, 6, 8, 9, 10]::int[], '6a58e6519f6d2713672548059e6faab1', '3385675f6bae97e0a5ed4c43e14c55a3'),
  (23699, 'Santa Ana College', 'HSRDG 089', 'objective', array[0, 1, 3, 5, 6, 8, 9, 10]::int[], '6a58e6519f6d2713672548059e6faab1', '3385675f6bae97e0a5ed4c43e14c55a3'),
  (24037, 'Santa Ana College', 'HSENG 083', 'objective', array[3, 6, 7, 9, 11, 12, 13]::int[], 'e554d11c5e499a3e9a36eb4c2d757498', '2b0bfa579f5b10ec7bd7ae6db387fba2'),
  (24377, 'Santa Ana College', 'HSENG 084', 'objective', array[0, 4, 7, 8, 10, 12, 13]::int[], 'e9dfff1edf3a90e93c2f81754e6e6926', 'b473360180e226f327a4edac0effdef5'),
  (34237, 'Santiago Canyon College', 'HSENG 066', 'objective', array[0, 1, 4, 5, 7, 8, 9, 10]::int[], '39ff2e93c78cefc4536b4c9b8d23f214', '5d290727310891980d9b82be882f4efe'),
  (34238, 'Santiago Canyon College', 'HSENG 066', 'slo', array[0, 1, 4, 5, 7, 8, 9, 10]::int[], '39ff2e93c78cefc4536b4c9b8d23f214', '5d290727310891980d9b82be882f4efe'),
  (34239, 'Santiago Canyon College', 'HSENG 083', 'objective', array[3, 6, 7, 9, 11, 12, 13]::int[], 'e554d11c5e499a3e9a36eb4c2d757498', '2b0bfa579f5b10ec7bd7ae6db387fba2'),
  (34403, 'Santiago Canyon College', 'HSENG 067', 'objective', array[0, 2, 6, 7, 8]::int[], '4de8d5bed7a41c712a0a29d7cdd7b41e', '03c5052d9de657b3b529b2a7c31476aa'),
  (34405, 'Santiago Canyon College', 'HSENG 084', 'objective', array[0, 4, 7, 8, 10, 12, 13]::int[], 'e9dfff1edf3a90e93c2f81754e6e6926', 'b473360180e226f327a4edac0effdef5'),
  (34578, 'Santiago Canyon College', 'HSRDG 089', 'objective', array[0, 1, 3, 5, 6, 8, 9, 10]::int[], '6a58e6519f6d2713672548059e6faab1', '3385675f6bae97e0a5ed4c43e14c55a3'),
  (34579, 'Santiago Canyon College', 'HSRDG 089', 'slo', array[0, 1, 3, 5, 6, 8, 9, 10]::int[], '6a58e6519f6d2713672548059e6faab1', '3385675f6bae97e0a5ed4c43e14c55a3'),
  (233692, 'Santa Ana College', 'HSENG 097', 'objective', array[0, 2, 7, 9, 11]::int[], '78ff66018b7fdad68de2c2a496ec9075', 'e3a6bd4d565cb93f5ae131b51c9eb233')
), target as (
  select o.id, p.to_fp, k.outcomes
  from plan p join public.course_outcomes o on o.id = p.id and o.college = p.college and o.course_code = p.course_code and o.kind = p.kind
  cross join lateral (select jsonb_agg(e.line order by e.n) as outcomes from jsonb_array_elements(o.outcomes)
                      with ordinality e(line, n) where (e.n - 1)::int <> all (p.places)) k
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(k.outcomes::text) = p.to_fp and o.maps_to is null
), fresh(college, course_code, course_title, kind, heading, lead, outcomes, maps_to, shape, fingerprint, source_url, source_kind, source_system, read_run, confidence, flags) as (values
  ('Santa Ana College', 'HSENG 065', 'English Fundamentals 1', 'objective', 'Course Objectives', 'At the conclusion of this course, the student should be able to:', '["Identify and produce proper grammar, mechanics, and format in sentences and letters.", "Classify four different types of sentences."]'::jsonb, null::jsonb, 'list', '0f4320b7008be02bbed0799d197b4265', 'https://sac.curriqunet.com/DynamicReports/AllFieldsReportByEntity/10560?entityType=Course&reportId=267', 'course_outline', 'curriqunet', 53089138021, 90, array['public_outline_read']::text[]),
  ('Santa Ana College', 'HSENG 065', 'English Fundamentals 1', 'slo', 'Student Learning Outcomes', 'At the conclusion of this course, the student should be able to:', '["Identify and produce proper grammar, mechanics, and format in sentences and letters.", "Classify four different types of sentences."]'::jsonb, null::jsonb, 'list', '0f4320b7008be02bbed0799d197b4265', 'https://sac.curriqunet.com/DynamicReports/AllFieldsReportByEntity/10560?entityType=Course&reportId=267', 'course_outline', 'curriqunet', 53089138021, 90, array['public_outline_read']::text[])
), guard as (
  select (select count(*) from target) as n,
         (select count(*) from fresh f where md5(f.outcomes::text) = f.fingerprint) as made,
         (select count(*) from public.course_outcomes o where o.college = 'Santa Ana College'
             and regexp_replace(upper(o.course_code), '[^A-Z0-9]', '', 'g') in ('HSENG065', 'HSENG65')) as there
), changed as (
  update public.course_outcomes o set outcomes = t.outcomes, fingerprint = t.to_fp
    from target t, guard g where g.n = 12 and g.made = 2 and g.there = 0 and o.id = t.id
  returning o.id
), added as (
  insert into public.course_outcomes (college, course_code, course_title, kind, heading, lead, outcomes, maps_to, shape, fingerprint, source_url, source_kind, source_system, read_run, confidence, flags)
  select f.college, f.course_code, f.course_title, f.kind, f.heading, f.lead, f.outcomes, f.maps_to, f.shape, f.fingerprint, f.source_url, f.source_kind, f.source_system, f.read_run, f.confidence, f.flags from fresh f, guard g where g.n = 12 and g.made = 2 and g.there = 0
  returning id
)
select case when g.n = 12 and g.made = 2 and g.there = 0
            then jsonb_build_object('updated', (select count(*) from changed), 'inserted', (select count(*) from added))
            else ('refused by the guard: ' || g.n || ' of 12 rows stand as they were read, ' || g.made || ' of 2 new lists hash as planned, '
                  || g.there || ' rows of HSENG 065 stand')::int::text::jsonb end as result
from guard g;
