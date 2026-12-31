-- declared-rows: public.course_outcomes 12
-- Six course outlines go back to the college that published them: 12 rows take their own college and course code (S881).
-- Each outline printed another college's control number, so its SLOs and objectives stood under an unrelated course there.
-- The text, title, source link, read run and load time stay as they are.
-- "Fix a wrong rule at its source" (CLAUDE.md): kb/_laccd_elumen_read.py filed an outline by its control number alone; since S881 its title
-- or its code must agree with the course that number names. Written from the live rows of 2026-12-31T18:42:41.476219+00:00.
-- The guard: each row is found by id and must hold the college, the code, the marks and the list (md5) it was read with. All 12 rows or nothing.
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-31_s881_outlines_home_receipt.json
-- ROLLBACK: kb/migrations/2026-12-31_s881_outlines_home_rollback.sql

with move(id, fp, now_college, now_code, now_confidence, now_flags, college, course_code, confidence, flags) as (values
  (56462, 'c4f9d36201c05204d293de2523022aa9', 'Cerritos College', 'AUTO 205', 95, array['tenant_college_differs']::text[], 'East Los Angeles College', 'PUBSERV 155', 70, array['coci_control_elsewhere','outside_active_programs']::text[]),
  (56463, '46829ec091634ff7d1cfc0a6b0be8d20', 'Cerritos College', 'AUTO 205', 95, array['tenant_college_differs']::text[], 'East Los Angeles College', 'PUBSERV 155', 70, array['coci_control_elsewhere','outside_active_programs']::text[]),
  (59288, '8fdb0a8d7a8fa23963263e6853c044eb', 'Los Angeles Harbor College', 'HISTORY 081', 95, array['tenant_college_differs']::text[], 'Los Angeles City College', 'HISTORY 073', 70, array['coci_control_elsewhere']::text[]),
  (59289, 'd9d932efe52d64a5ab350727adebd4f8', 'Los Angeles Harbor College', 'HISTORY 081', 95, array['tenant_college_differs']::text[], 'Los Angeles City College', 'HISTORY 073', 70, array['coci_control_elsewhere']::text[]),
  (69057, '97e13a5ee05118cd26466c67c677b051', 'Napa Valley College', 'JOURNAL 219-3', 30, array['tenant_college_differs','no_code_match']::text[], 'Los Angeles City College', 'JOURNAL 219-3', 70, array['coci_control_elsewhere','outside_active_programs']::text[]),
  (69058, '6ca5169595aed18ca5964b6acaba3a95', 'Napa Valley College', 'JOURNAL 219-3', 30, array['tenant_college_differs','no_code_match']::text[], 'Los Angeles City College', 'JOURNAL 219-3', 70, array['coci_control_elsewhere','outside_active_programs']::text[]),
  (156539, '0b94948106d44f8aeacbd8483e05ceef', 'Diablo Valley College', 'HORT 112', 95, array['tenant_college_differs']::text[], 'Glendale Community College', 'FTVM 49', 70, array['coci_control_elsewhere','outside_active_programs']::text[]),
  (156540, 'da72389689dc0ab2e4b4088d946394d7', 'Diablo Valley College', 'HORT 112', 95, array['tenant_college_differs']::text[], 'Glendale Community College', 'FTVM 49', 70, array['coci_control_elsewhere','outside_active_programs']::text[]),
  (156669, '4322df802d655d0bf2601c2de8a83d9b', 'East Los Angeles College', 'KIN ATH 513', 95, array['tenant_college_differs']::text[], 'Glendale Community College', 'JOURN 106', 70, array['coci_control_elsewhere','outside_active_programs']::text[]),
  (156670, '88493125433d419e946bd9a50da9db2b', 'East Los Angeles College', 'KIN ATH 513', 95, array['tenant_college_differs']::text[], 'Glendale Community College', 'JOURN 106', 70, array['coci_control_elsewhere','outside_active_programs']::text[]),
  (157265, '3d3a095ccf0c327c7d3672f17e45d64d', 'Pasadena City College', 'PHOT 101', 95, array['tenant_college_differs']::text[], 'Glendale Community College', 'BIOL 123H', 70, array['coci_control_elsewhere']::text[]),
  (157266, 'ff35c6a8c4db6b9997c993d4a934f0f2', 'Pasadena City College', 'PHOT 101', 95, array['tenant_college_differs']::text[], 'Glendale Community College', 'BIOL 123H', 70, array['coci_control_elsewhere']::text[])
), target as (
  select m.* from move m join public.course_outcomes o on o.id = m.id
  where o.college = m.now_college and o.course_code = m.now_code and md5(o.outcomes::text) = m.fp and o.fingerprint = m.fp
    and o.confidence = m.now_confidence and o.flags = m.now_flags and o.maps_to is null
    and not exists (select 1 from public.course_outcomes t where t.college = m.college and t.kind = o.kind
                    and regexp_replace(upper(regexp_replace(t.course_code, '[\s-]+', '', 'g')), '(^|[^0-9.])0+([0-9])', '\1\2', 'g')
                      = regexp_replace(upper(regexp_replace(m.course_code, '[\s-]+', '', 'g')), '(^|[^0-9.])0+([0-9])', '\1\2', 'g'))
), guard as (
  select count(*) as n, count(*) = 12 as ok from target
), changed as (
  update public.course_outcomes o set college = t.college, course_code = t.course_code, confidence = t.confidence, flags = t.flags
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
)
select case when g.ok then jsonb_build_object('updated', (select count(*) from changed))
            else ('refused by the guard: ' || g.n || ' of 12 rows stand as they were read')::int::text::jsonb end as result
from guard g;
