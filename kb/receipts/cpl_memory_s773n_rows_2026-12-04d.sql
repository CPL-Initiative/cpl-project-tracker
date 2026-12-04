-- cpl_memory rows for the S773n night run (the CPL Queue routine's 13:12Z firing of 2026-12-04): the light checkpoint.
-- 2 rows: one finding, one pitfall. INSERT ... ON CONFLICT (slug) DO NOTHING, status 'proposed',
-- author 'S773n night run'; every summary is 400 characters or fewer.
-- APPLIED 2026-12-04 by the run through execute_sql; the read-back returned the two slugs, status proposed
-- (summaries 393 and 357 characters). The text is in the table; read it there by slug.
-- ROLLBACK:
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S773n night run' and slug in ('f-absent-pins-are-no-closed-list-programs-s773n','p-insert-above-a-loop-moves-it-under-the-new-if-s773n'));
--   delete from public.cpl_memory where author = 'S773n night run' and slug in ('f-absent-pins-are-no-closed-list-programs-s773n','p-insert-above-a-loop-moves-it-under-the-new-if-s773n');

select slug, status, author from public.cpl_memory where slug in ('f-absent-pins-are-no-closed-list-programs-s773n','p-insert-above-a-loop-moves-it-under-the-new-if-s773n');
