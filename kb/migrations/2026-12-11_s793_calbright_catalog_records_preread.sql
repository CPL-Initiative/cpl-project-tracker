-- Pre-read for kb/migrations/2026-12-11_s793_calbright_catalog_records.sql (S793), read-only: one SELECT, one JSON
-- value. Each of the 11 control numbers as it stands live (run, checked, measure, total, outcome count), what
-- the guard expects, and the state's status of each program and of 42338's courses.
select json_build_object(
'rows', (select json_agg(json_build_object('cn', r.control_number, 'run', r.extracted_run, 'checked', r.checked,
                 'measure', r.measure, 'total_min', r.total_min,
                 'plos', coalesce(jsonb_array_length(r.record->'program'->'outcomes'), 0)) order by r.control_number)
           from public.program_requirement_records r
          where r.college = 'Calbright College Credit' and r.control_number in ('38571', '38572', '38573', '41516', '42338', '43231', '43528', '43529', '44618', '44851', '46233')),
'expect', json_build_object('updated_run', 39006334571,
                            'unchecked', true, 'plos', 0, 'absent', json_build_array('42338')),
'coci', (select json_agg(json_build_object('cn', p.control_number, 'status', p.status) order by p.control_number)
           from public.coci_college_programs p
          where p.college = 'Calbright College Credit' and p.control_number in ('38571', '38572', '38573', '41516', '42338', '43231', '43528', '43529', '44618', '44851', '46233', '41215', '42862', '46480')),
'courses_42338', (select json_agg(json_build_object('code', c.course_code, 'course_cn', c.course_control_number))
                    from public.coci_program_courses c
                   where c.college = 'Calbright College Credit' and c.program_control_number = '42338'));
