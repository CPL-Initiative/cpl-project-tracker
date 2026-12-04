-- cpl_memory rows for SkyQuokka (S772), Sam's session, 2026-12-04. APPLIED by the S772 conductor through the Supabase MCP
-- (2026-12-04), before this checkpoint; this file records them, it does not re-run them.
-- 5 rows, author 'SkyQuokka (S772)', status proposed; each logged in cpl_memory_log as action 'create'.
--   m-s772-checkpoint                              milestone  the S772 checkpoint (this PR)
--   f-subjects-held-codes-live-s772                fact       #4150's three held codes live: 3 kb_curation rows under subjects-s771-held@bot (run 47244845103)
--   f-noncredit-chip-b-display-live-s772           fact       noncredit chip PR B live: display run 47251765331, 19,182 of 19,344 statements, 162 missing
--   p-test-reads-nightly-rebuilt-status-s772       pitfall    a test reading a file main rebuilds goes red when its generator changes (#4149)
--   f-ready-comment-sweep-merges-in-minutes-s772   fact       the session Ready comment starts a COBIx sweep (#4151): Ready to merged in 1 to 3 minutes
-- The row text lives in the table; the conductor wrote it and the verify below reads it. No row is superseded.
-- ROLLBACK (by slug):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where slug in ('m-s772-checkpoint', 'f-subjects-held-codes-live-s772', 'f-noncredit-chip-b-display-live-s772', 'p-test-reads-nightly-rebuilt-status-s772', 'f-ready-comment-sweep-merges-in-minutes-s772'));
--   delete from public.cpl_memory where slug in ('m-s772-checkpoint', 'f-subjects-held-codes-live-s772', 'f-noncredit-chip-b-display-live-s772', 'p-test-reads-nightly-rebuilt-status-s772', 'f-ready-comment-sweep-merges-in-minutes-s772');
-- VERIFY (one execute_sql call; expect 5 rows, status proposed, summary_chars at most 400, creates 1):
select m.slug, m.kind, m.status, m.author, length(m.summary) as summary_chars,
       count(l.id) filter (where l.action = 'create') as creates
from public.cpl_memory m left join public.cpl_memory_log l on l.memory_id = m.id
where m.slug in
  ('m-s772-checkpoint','f-subjects-held-codes-live-s772','f-noncredit-chip-b-display-live-s772',
   'p-test-reads-nightly-rebuilt-status-s772','f-ready-comment-sweep-merges-in-minutes-s772')
group by m.slug, m.kind, m.status, m.author, m.summary order by m.slug;
