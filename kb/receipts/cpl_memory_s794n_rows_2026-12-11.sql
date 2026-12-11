-- NOT RUN. Drafted by the S794n night run (the 09:12Z firing of 2026-12-11). Database writes go only through
-- kb/migrations and .apply (handoff 794, Safety patterns), so the next checkpoint's memory-rows migration carries this row.
-- 1 row (proposed). Summary at most 400 characters.
-- ROLLBACK (by slug): delete from cpl_memory_log where memory_id in (select id from cpl_memory where slug = 'm-collection-s794n-1');
--                     delete from cpl_memory where slug = 'm-collection-s794n-1';
insert into cpl_memory (slug,kind,title,summary,tags,status,source,author,event_date) values
('m-collection-s794n-1','milestone','S794n night, 09:12Z firing of Dec 11: twelve cleared PRs given fresh tests; Chaffey trial passed, full read queued','2026-12-11: a re-run of failed jobs repeats the old merge with main, so nine cleared PRs took a fresh run from the cobix-review label and three dirty ones (#4559, #4579, #4566) took main once. MUSC moves live (16 rows). Chaffey trial 48753616292 passed after #4582; full read 48755220313 queued (883 courses). Hunt rows: 4 added. PR #4586.',array['program-requirements-harvest','course-outcomes','scheduled-sessions'],'proposed','S794n night run, docs/session_794_handoff.md','S794n','2026-12-11')
on conflict (slug) do nothing;
