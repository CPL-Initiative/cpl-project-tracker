-- cpl_memory rows for the S768n night run's 09:12Z firing of 2026-12-03 (light checkpoint).
-- 3 rows: one collection marker, two decisions. INSERT ... ON CONFLICT (slug) DO NOTHING, status 'proposed',
-- author 'S768n night run'; every summary is 400 characters or fewer.
-- APPLIED 2026-12-03 by the run through execute_sql (3 rows returned, status proposed); the read-back is the last statement.
-- ROLLBACK:
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S768n night run' and slug in ('m-collection-s768n','d-orphan-run-is-not-a-live-session-s768n','d-foothill-full-reread-not-patch-s768n'));
--   delete from public.cpl_memory where author = 'S768n night run' and slug in ('m-collection-s768n','d-orphan-run-is-not-a-live-session-s768n','d-foothill-full-reread-not-patch-s768n');

insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date,related) values
('m-collection-s768n','fact','S768n night: 39 program records at six colleges from item 1''s paid reads','2026-12-03, the routine''s 09:12Z firing: 39 program records inserted and live (19,172 to 19,211) at Bakersfield 9, Victor Valley 14, Napa Valley 2, Cabrillo 6, Fresno City 3, Allan Hancock 5; paid reads about $2.92; land PR #4115. No outline row. #4112 turned main green. Six more free captures were left running.','{program-requirements-harvest,collection,item-1}','proposed','docs/session_768_handoff.md',null,null,'S768n night run','2026-12-03','{}'),
('d-orphan-run-is-not-a-live-session-s768n','decision','A run a signed-off firing left behind does not make a session live','2026-12-03: the routine''s start rule ends a firing when a PR moved in 30 minutes or a run is in flight. The 09:12Z firing found both, but the PR update was COBIx''s review and the run was a capture the 06:12Z firing''s night section named as left for the next firing after it signed off. It went on as S768n. Check who made the update and whether the section let the run go.','{queue,scheduled-sessions,decision}','proposed','docs/session_768_handoff.md',null,null,'S768n night run','2026-12-03','{}'),
('d-foothill-full-reread-not-patch-s768n','decision','Foothill''s zero-padded 404s: a retry in the reader and a full reread, not a 50-page patch','2026-12-03, #4111: a 404 is read again with the number''s zeros dropped (ART 015A at ART-15A); retry_alternates sits outside read_one and read_courses so the parser fingerprint stays 2629a09a. The loader takes a host''s newest read whole, so a partial reread would stand in for the 4-slice read; the fix is full reread 47078468453.','{course-outcomes,foothill,reader,decision}','proposed','docs/session_768_handoff.md',null,null,'S768n night run','2026-12-03','{}')
on conflict (slug) do nothing;

select slug, status, author from public.cpl_memory where slug in ('m-collection-s768n','d-orphan-run-is-not-a-live-session-s768n','d-foothill-full-reread-not-patch-s768n');
