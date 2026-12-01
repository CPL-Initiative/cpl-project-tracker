-- cpl_memory row for S758 (SkyShearwater): Sam's every-tracker-PR merge rule (1:55 PM PT, 2026-11-30, confirmed in session).
-- Drafted in the rule PR; not yet applied. A session applies it once the rule PR is on main (a cpl_memory write merges on COBIx's check).
-- INSERT ... ON CONFLICT (slug) DO NOTHING, status proposed, author 'S758 (SkyShearwater)'; the summary is 390 characters.
-- r-internal-commons-merge-on-cobix-check-sam-2026-11-30 stays as history; this rule supersedes it in scope for the merge.
-- r-cor-wave-merge-on-cobix-check-sam-2026-11-30 now governs only how a COR wave loads; the merge follows this rule.
-- ROLLBACK (removes the row and its log row):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S758 (SkyShearwater)' and slug = 'r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30');
--   delete from public.cpl_memory where author = 'S758 (SkyShearwater)' and slug = 'r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30';

insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date) values
('r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30','decision','Every tracker PR may merge on a green test plus COBIx''s check','Sam, 2026-11-30, 1:55 PM PT, relayed by COBIx and confirmed in session: every tracker PR may merge once test is green on the current head and a cobi-cto comment with <!-- cobix --> says "No blockers" and names the current head SHA. Only three acts wait for Sam ("COBIx''s three"): a migration apply, a delete of college- or person-entered data, funding figures to colleges. Tracker PRs only.',array['merge','ruling','branch-policy','cobix'],'proposed','docs/reference/sam_rulings.md',null,null,'S758 (SkyShearwater)','2026-11-30')
on conflict (slug) do nothing;

insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'S758 (SkyShearwater)', 'create', 'S758 (2026-11-30)', to_jsonb(m)
from public.cpl_memory m where m.slug = 'r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30' and m.author = 'S758 (SkyShearwater)'
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');

select slug, kind, status, length(summary) as summary_len from public.cpl_memory where slug = 'r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30' and author = 'S758 (SkyShearwater)';
