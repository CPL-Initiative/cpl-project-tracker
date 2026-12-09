-- Mapped remint (S786, #4419): the fresh read the apply's P3 needs. Every kb_curation row on a split id,
-- and every pointer row (merge_into, honors_of) naming one. One SELECT, one JSON value; the WHERE bounds it,
-- so no Range paging. Save the value as live.json. Expected today: [] (the committed overlay holds none).
with ids(id) as (select unnest(array['COMP M1038', 'DENT M1105']))
select coalesce(json_agg(json_build_object('course_id', k.course_id, 'field', k.field, 'value', k.value,
                                           'reviewer_email', k.reviewer_email) order by k.course_id, k.field),
                '[]'::json)
from public.kb_curation k
where k.course_id in (select id from ids)
   or (k.field in ('merge_into', 'honors_of') and k.value in (select id from ids));
