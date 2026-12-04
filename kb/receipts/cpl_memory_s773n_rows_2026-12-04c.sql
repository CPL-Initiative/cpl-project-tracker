-- cpl_memory rows for the S773n night run (the CPL Queue routine's 11:12Z firing of 2026-12-04): the light checkpoint.
-- 3 rows: one milestone, one finding, one pitfall. INSERT ... ON CONFLICT (slug) DO NOTHING, status 'proposed',
-- author 'S773n night run'; every summary is 400 characters or fewer.
-- APPLIED 2026-12-04 by the run through execute_sql; the read-back returned the three slugs, status proposed
-- (summaries 343, 377 and 357 characters). The text is in the table; read it there by slug.
-- ROLLBACK:
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S773n night run' and slug in ('m-collection-s773n-3','f-rule-a-site-tail-sdccd-s773n','p-pr-test-reads-stale-main-merge-ref-s773n'));
--   delete from public.cpl_memory where author = 'S773n night run' and slug in ('m-collection-s773n-3','f-rule-a-site-tail-sdccd-s773n','p-pr-test-reads-stale-main-merge-ref-s773n');

select slug, status, author from public.cpl_memory where slug in ('m-collection-s773n-3','f-rule-a-site-tail-sdccd-s773n','p-pr-test-reads-stale-main-merge-ref-s773n');
