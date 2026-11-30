-- cpl_memory row for S758 (SkyShearwater), Part 1 Build 0 of Sam's 2026-11-30 afternoon note: the COR-wave merge rule.
-- Drafted in the Build 0 PR; not yet applied. Sam applies it, or tells a session to (live cpl_memory waits for him).
-- INSERT ... ON CONFLICT (slug) DO NOTHING, status proposed, author 'S758 (SkyShearwater)'; the summary is 384 characters.
-- r-internal-commons-merge-on-cobix-check-sam-2026-11-30 stays (signed-in Commons pages); this row adds the COR-wave exception beside it.
-- ROLLBACK (removes the row and its log row):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S758 (SkyShearwater)' and slug = 'r-cor-wave-merge-on-cobix-check-sam-2026-11-30');
--   delete from public.cpl_memory where author = 'S758 (SkyShearwater)' and slug = 'r-cor-wave-merge-on-cobix-check-sam-2026-11-30';

insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date) values
('r-cor-wave-merge-on-cobix-check-sam-2026-11-30','decision','COR collection wave PRs may load and merge on green checks plus COBIx''s check','Sam, 2026-11-30, wave merge rule set 12:02 PM PT: a COR collection wave PR may load and merge once intake, tests and size guard are green and a cobi-cto comment with <!-- cobix -->, "No blockers" and the current head SHA is on it. Load on the PR branch, commit the receipt with its undo, merge; one line in the morning brief. Only COR waves; other loads and public pages wait for Sam.',array['merge','cor-collection','course-outcomes','ruling','branch-policy','cobix'],'proposed','docs/reference/sam_rulings.md',null,null,'S758 (SkyShearwater)','2026-11-30')
on conflict (slug) do nothing;

insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'S758 (SkyShearwater)', 'create', 'S758 (2026-11-30)', to_jsonb(m)
from public.cpl_memory m where m.slug = 'r-cor-wave-merge-on-cobix-check-sam-2026-11-30' and m.author = 'S758 (SkyShearwater)'
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');

select slug, kind, status, length(summary) as summary_len from public.cpl_memory where slug = 'r-cor-wave-merge-on-cobix-check-sam-2026-11-30' and author = 'S758 (SkyShearwater)';
