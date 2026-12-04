-- cpl_memory rows for SkyQuokka (S772), Sam's session, 2026-12-04. APPLIED by the S772 conductor through the Supabase MCP
-- (2026-12-04), before this checkpoint; this file records them, it does not re-run them.
-- 8 rows, author 'SkyQuokka (S772)'; each logged in cpl_memory_log as action 'create'. The first five were written
-- before the first checkpoint (#4157); the last three later the same session, recorded at the S772 refresh checkpoint.
--   m-s772-checkpoint                              milestone  the S772 checkpoint (this PR)
--   f-subjects-held-codes-live-s772                fact       #4150's three held codes live: 3 kb_curation rows under subjects-s771-held@bot (run 47244845103)
--   f-noncredit-chip-b-display-live-s772           fact       noncredit chip PR B live: display run 47251765331, 19,182 of 19,344 statements, 162 missing
--   p-test-reads-nightly-rebuilt-status-s772       pitfall    a test reading a file main rebuilds goes red when its generator changes (#4149)
--   f-ready-comment-sweep-merges-in-minutes-s772   fact       the session Ready comment starts a COBIx sweep (#4151): Ready to merged in 1 to 3 minutes
--   d-noncredit-exam-credit-counts-teachout-courses-s772  decision  Sam's ruling (Dec 3, 7:17 PM PT): noncredit courses COCI lists as
--                                                  "Active - Teachout Only" count toward exam credit, because students still take them;
--                                                  COURSE_LIVE stays; Cabrillo reads 39 of 81 (#4158). Created proposed, then verified
--                                                  (status verified, verified_by Sam); its log holds the create and the verify.
--   f-adult-ed-page-source-in-vault-s772           fact       the Adult Ed page's source is CPLBrain/04-projects/cpl-initiative/
--                                                  20261125_Adult_Ed_CPL_Starting_Points/page.html (CPLBrain#906); edit it first
--   d-adult-ed-approved-coci-programs-count-s772   decision   COCI noncredit programs with STATUS Approved count too (PROGRAM_LIVE =
--                                                  Active, Approved; #4159): rows matched 275 to 311 of 419; proposed
-- The row text lives in the table; the conductor wrote it and the verify below reads it. No row is superseded. Every summary_chars must read at most 400.
-- ROLLBACK (by slug):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where slug in ('m-s772-checkpoint', 'f-subjects-held-codes-live-s772', 'f-noncredit-chip-b-display-live-s772', 'p-test-reads-nightly-rebuilt-status-s772', 'f-ready-comment-sweep-merges-in-minutes-s772', 'd-noncredit-exam-credit-counts-teachout-courses-s772', 'f-adult-ed-page-source-in-vault-s772', 'd-adult-ed-approved-coci-programs-count-s772'));
--   delete from public.cpl_memory where slug in ('m-s772-checkpoint', 'f-subjects-held-codes-live-s772', 'f-noncredit-chip-b-display-live-s772', 'p-test-reads-nightly-rebuilt-status-s772', 'f-ready-comment-sweep-merges-in-minutes-s772', 'd-noncredit-exam-credit-counts-teachout-courses-s772', 'f-adult-ed-page-source-in-vault-s772', 'd-adult-ed-approved-coci-programs-count-s772');
-- VERIFY (one execute_sql call; expect 8 rows, summary_chars at most 400, creates 1 each; status proposed on all but
-- d-noncredit-exam-credit-counts-teachout-courses-s772, which reads verified with verified_by Sam):
select m.slug, m.kind, m.status, m.author, m.verified_by, length(m.summary) as summary_chars,
       count(l.id) filter (where l.action = 'create') as creates
from public.cpl_memory m left join public.cpl_memory_log l on l.memory_id = m.id
where m.slug in
  ('m-s772-checkpoint','f-subjects-held-codes-live-s772','f-noncredit-chip-b-display-live-s772',
   'p-test-reads-nightly-rebuilt-status-s772','f-ready-comment-sweep-merges-in-minutes-s772',
   'd-noncredit-exam-credit-counts-teachout-courses-s772','f-adult-ed-page-source-in-vault-s772',
   'd-adult-ed-approved-coci-programs-count-s772')
group by m.slug, m.kind, m.status, m.author, m.verified_by, m.summary order by m.slug;
