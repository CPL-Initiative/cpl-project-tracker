-- cpl_memory row for S758 (SkyShearwater), Part B of Sam's 2026-11-30 note: the internal-merge rule.
-- Drafted in the Part B PR; not yet applied. Sam applies it, or tells a session to (live cpl_memory waits for him).
-- INSERT ... ON CONFLICT (slug) DO NOTHING, status proposed, author 'S758 (SkyShearwater)'; the summary is 382 characters.
-- d-gh-merge-after-gh-read-s757d stays (how a session merges); f-sessions-cannot-merge-s757d stays superseded by it.
-- ROLLBACK (removes the row and its log row):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S758 (SkyShearwater)' and slug = 'r-internal-commons-merge-on-cobix-check-sam-2026-11-30');
--   delete from public.cpl_memory where author = 'S758 (SkyShearwater)' and slug = 'r-internal-commons-merge-on-cobix-check-sam-2026-11-30';

insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date) values
('r-internal-commons-merge-on-cobix-check-sam-2026-11-30','decision','Signed-in Commons pages may merge on a green test plus COBIx''s check','Sam, 2026-11-30, "do all 3": a PR that touches only signed-in Commons pages may merge on a green test plus COBIx''s check: a cobi-cto comment with <!-- cobix -->, "No blockers" and the current head SHA. Sam looks afterward; revert available. Public pages, the Worker, auth, RLS, migrations, secrets and data deletes still wait for Sam. Classified by files changed; unclear is public.',array['merge','commons','ruling','branch-policy','cobix'],'proposed','docs/reference/sam_rulings.md',null,null,'S758 (SkyShearwater)','2026-11-30')
on conflict (slug) do nothing;

insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'S758 (SkyShearwater)', 'create', 'S758 (2026-11-30)', to_jsonb(m)
from public.cpl_memory m where m.slug = 'r-internal-commons-merge-on-cobix-check-sam-2026-11-30' and m.author = 'S758 (SkyShearwater)'
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');

select slug, kind, status, length(summary) as summary_len from public.cpl_memory where slug = 'r-internal-commons-merge-on-cobix-check-sam-2026-11-30' and author = 'S758 (SkyShearwater)';
