-- WEXP cleanup A1 re-mint (S777), the fresh read P3 needs: every kb_curation row on an M-ID this re-mint
-- moves, and every pointer row (merge_into, honors_of) naming one. One SELECT, one JSON value; the WHERE
-- bounds it, so no Range paging. Save the value as live.json and pass it as --fresh-read.
with ids(id) as (select unnest(array[
    'BUSI M1091',
    'BUSI M10QJ',
    'CDEV M10TB',
    'ELET M10FR',
    'FIRE M1320',
    'ITIS M11PO',
    'REAL M10DR',
    'REAL M10DS',
    'THTR M10RN'
]))
select coalesce(json_agg(json_build_object('course_id', k.course_id, 'field', k.field, 'value', k.value,
                                           'reviewer_email', k.reviewer_email) order by k.course_id, k.field),
                '[]'::json)
from public.kb_curation k
where k.course_id in (select id from ids)
   or (k.field in ('merge_into', 'honors_of') and k.value in (select id from ids));
