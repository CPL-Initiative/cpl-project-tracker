-- cpl_memory, SkyKowari (S769), 2026-12-03: Sam's 6:58 AM PT correction supersedes the Dec 2 3:30 PM PT
-- "Collect as a bottom bar" reading. Sam said so explicitly (relayed in session): he did NOT ask to move Collect into a
-- bottom bar; a click that opens a new view opens it in a side or bottom bar (s/b bar) on the page. #4102 built the
-- misreading; the superseding PR restores the Collect cards. No trigger writes cpl_memory_log, so two log rows are
-- inserted below. APPLIED via the Supabase MCP 2026-12-03 ~15:12Z; the VERIFY read returned the old row superseded
-- (superseded_by r-sbbar-views-sam-2026-12-03) and the new row verified; the log read returned create + supersede.
--
-- BEFORE (read live 2026-12-03 ~15:15Z): r-cdc-bottom-bar-sam-2026-12-02, id 7cd13d48-d006-4d7a-9f26-6d1aa6618a3e,
--   status 'verified', superseded_by null, updated_at 2026-12-03 00:46:27.004178+00.

insert into public.cpl_memory (slug, kind, status, org, visibility, title, summary, detail, source, tags, event_date, author, verified_by, verified_at)
values ('r-sbbar-views-sam-2026-12-03', 'decision', 'verified', 'cpl', 'internal',
  'Sam: a click that opens a new view opens it in a side or bottom bar on the page; Collect keeps its cards',
  'Sam, Dec 3 6:58 AM PT, correcting the reading of his Dec 2 3:30 PM PT ruling: he did NOT ask to move Collect into a bottom bar. A click that opens a new view opens it in a side or bottom bar (s/b bar) on the page. The Collect cards return; their detail tables open in a bottom bar on a click. Supersedes r-cdc-bottom-bar-sam-2026-12-02.',
  'The Collect column (Colleges and catalogs, Programs, Courses data) is restored beside Curate and Connect with its marks and "Collect: n of 3 cards need action" line. The sticky Collect bar (#4102) is removed; its six tabs (Colleges, Catalogs, Programs, Outlines, Sources, More) and college picker open in a bottom bar for wide work, the sidebar for narrow work, and the page never changes. The rule holds for every Commons card; each converts at its UI pass.',
  'Sam, 2026-12-03 6:58 AM PT, relayed in session S769', array['commons','collect','cdc','sidebars'], date '2026-12-03', 'SkyKowari (S769)', 'Sam Lee', now())
on conflict (slug) do nothing;

update public.cpl_memory set status = 'superseded', superseded_by = 'r-sbbar-views-sam-2026-12-03'
 where slug = 'r-cdc-bottom-bar-sam-2026-12-02' and status = 'verified' and superseded_by is null;

insert into public.cpl_memory_log (memory_id, at, actor, action, note, before, after)
select id, now(), 'SkyKowari (S769)', 'create', 'Sam''s correction of 2026-12-03 6:58 AM PT, relayed in session S769', null,
  jsonb_build_object('source', source, 'status', status) from public.cpl_memory where slug = 'r-sbbar-views-sam-2026-12-03'
union all
select id, now(), 'SkyKowari (S769)', 'supersede', 'Replaced by r-sbbar-views-sam-2026-12-03 (Sam, explicit: he did not ask to move Collect into a bottom bar)',
  jsonb_build_object('status', 'verified'), jsonb_build_object('status', status, 'superseded_by', superseded_by) from public.cpl_memory where slug = 'r-cdc-bottom-bar-sam-2026-12-02';

-- ROLLBACK:
--   delete from public.cpl_memory_log where actor = 'SkyKowari (S769)' and memory_id in (select id from public.cpl_memory where slug in ('r-cdc-bottom-bar-sam-2026-12-02','r-sbbar-views-sam-2026-12-03'));
--   delete from public.cpl_memory where slug = 'r-sbbar-views-sam-2026-12-03' and author = 'SkyKowari (S769)';
--   update public.cpl_memory set status = 'verified', superseded_by = null where slug = 'r-cdc-bottom-bar-sam-2026-12-02';
-- VERIFY:
--   select slug, status, superseded_by from public.cpl_memory where slug in ('r-cdc-bottom-bar-sam-2026-12-02','r-sbbar-views-sam-2026-12-03');
