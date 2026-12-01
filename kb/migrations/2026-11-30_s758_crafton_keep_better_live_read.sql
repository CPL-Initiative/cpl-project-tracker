-- S758 (the seven lookup falses): keep-better's live read at Crafton Hills, in the compact form (read-only, one
-- SELECT, one JSON value; the form of kb/migrations/2026-11-28_s748_readers_cuy_keep_better_live_read.sql). Run it
-- after the paid read of 11766 and 41675 from their pinned pages files on its branch, and before step=reread.
-- kb/_live_read_expand.py checks the count and the md5 and writes keep-better's own shape as
-- kb/receipts/program_requirements_reread_s758_crafton_checked.json; then
--   python3 kb/_program_reread_keep_better.py kb/program_requirements_college/crafton_hills \
--     --checked kb/receipts/program_requirements_reread_s758_crafton_checked.json --run <the paid read's run>
with c(college) as (values ('Crafton Hills College')),
g as (select r.college, r.extracted_run::text as run,
             string_agg(r.control_number, ',' order by r.control_number collate "C") as cns
        from public.program_requirement_records r join c on c.college = r.college
       group by r.college, r.extracted_run)
select json_build_object(
  'what', 'S758 seven falses: keep-better live read, Crafton Hills (compact: live_runs grouped by run)',
  'form', 'compact-by-run',
  'read_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  'count', (select json_object_agg(c.college, (select count(*) from public.program_requirement_records r
                                                where r.college = c.college)) from c),
  'md5', (select json_object_agg(c.college,
            (select md5(coalesce(string_agg(r.control_number || ':' || r.extracted_run::text, ','
                                            order by r.control_number collate "C"), ''))
               from public.program_requirement_records r where r.college = c.college)) from c),
  'by_college', (select json_object_agg(c.college,
                   coalesce((select json_agg(r.control_number order by r.control_number collate "C")
                               from public.program_requirement_records r
                              where r.college = c.college and r.checked), '[]'::json)) from c),
  'live_runs', (select json_object_agg(c.college,
                  coalesce((select json_object_agg(g.run, g.cns) from g where g.college = c.college),
                           '{}'::json)) from c));
