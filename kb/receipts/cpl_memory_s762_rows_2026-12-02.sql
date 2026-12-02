-- cpl_memory rows for S762 (SkyShearwater), Sam's plain session of 2026-12-01 to 02: the Rule 9 checkpoint.
-- 4 rows: Sam's two rulings this run (verified_by 'Sam'), the run's milestone, one pitfall. INSERT ... ON CONFLICT
-- (slug) DO NOTHING, status 'proposed', author 'SkyShearwater (S762)'; every summary is 400 characters or fewer.
-- Applied 2026-12-02 about 02:10Z by S762 through execute_sql: 4 rows and 4 log rows live.
-- The milestone row m-s761-hidden-blockers-sweep was updated separately: kb/receipts/cpl_memory_s762_milestone_update_2026-12-02.sql.
-- ROLLBACK:
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'SkyShearwater (S762)' and slug in ('r-commons-marker-names-sam-not-you-sam-2026-12-02','r-losrios-bundle-commit-to-pr4-sam-2026-12-02','m-s762-ruled-marker-cards-pr18-prs-live','p-test-pins-apply-to-one-migration-s762'));
--   delete from public.cpl_memory where author = 'SkyShearwater (S762)' and slug in ('r-commons-marker-names-sam-not-you-sam-2026-12-02','r-losrios-bundle-commit-to-pr4-sam-2026-12-02','m-s762-ruled-marker-cards-pr18-prs-live','p-test-pins-apply-to-one-migration-s762');

insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date,related) values
('r-commons-marker-names-sam-not-you-sam-2026-12-02','decision','Sam: the Commons ruled marker reads "Sam ruled <date>" for every reader, never "You ruled"','Sam, 2026-12-02, taking COBIx''s recommendation: the Commons marker on a ruled item reads "Sam ruled Dec 1" for every reader. A "You ruled" form would need a sign-in address in shipped JS, which the page should not carry. Shipped in #4063 (PR C1).','{commons,ruled-marker,decision}','proposed','docs/session_763_handoff.md','Sam',now(),'SkyShearwater (S762)','2026-12-02','{}'),
('r-losrios-bundle-commit-to-pr4-sam-2026-12-02','decision','Sam: the Los Rios SLO bundle is committed to PR 4''s branch, never kept in session scratch','Sam, 2026-12-02: when PR 4 starts, commit read_losrios.py and the four Los Rios college files to its branch (gzipped: american_river is 6.3 MB, over the 5 MB guard). If too big, name his Downloads copy in the handoff. Master copy on COBIx''s computer, /workspace/cobix/notes/20261201-losrios-slo-read-bundle.tgz.','{course-outlines,los-rios,pr-4,decision}','proposed','docs/session_763_handoff.md','Sam',now(),'SkyShearwater (S762)','2026-12-02','{}'),
('m-s762-ruled-marker-cards-pr18-prs-live','milestone','S762: PR 18 and PR S live, the ruled marker and the cards'' format merged','S762 (SkyShearwater, 2026-12-01 to 02) merged #4061 (PR 18; load_overflow live, run 46780242983), #4063 (PR C1, ruled marker), #4057 (PR S; 148 Subjects saves live, none skipped, run 46786135819), #4064 (PR C2, cards read done of total), #4065, #4062. No PR open.','{commons,subjects,merge,milestone}','proposed','docs/session_763_handoff.md',null,null,'SkyShearwater (S762)','2026-12-02','{}'),
('p-test-pins-apply-to-one-migration-s762','pitfall','A test that pins .apply to one migration goes red the day .apply moves on','2026-12-02: #4061 and #4057 each turned a test red by moving kb/migrations/.apply off the migration a test pinned (flags, load_overflow). Fix at the source: accept that migration''s runner receipt (file and name match) once applied. Write new migration tests that way.','{ci,migrations,tests,pitfall}','proposed','docs/commons_lessons.md',null,null,'SkyShearwater (S762)','2026-12-02','{}')
on conflict (slug) do nothing;

insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'SkyShearwater (S762)', 'create', 'S762 checkpoint (2026-12-02)', to_jsonb(m)
from public.cpl_memory m where m.slug in ('r-commons-marker-names-sam-not-you-sam-2026-12-02','r-losrios-bundle-commit-to-pr4-sam-2026-12-02','m-s762-ruled-marker-cards-pr18-prs-live','p-test-pins-apply-to-one-migration-s762')
  and m.author = 'SkyShearwater (S762)'
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');

select json_agg(json_build_object('slug', slug, 'status', status, 'summary_len', length(summary)) order by slug)
from public.cpl_memory where slug in ('r-commons-marker-names-sam-not-you-sam-2026-12-02','r-losrios-bundle-commit-to-pr4-sam-2026-12-02','m-s762-ruled-marker-cards-pr18-prs-live','p-test-pins-apply-to-one-migration-s762') and author = 'SkyShearwater (S762)';
