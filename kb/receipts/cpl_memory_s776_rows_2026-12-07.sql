-- cpl_memory rows written by SkyPotoroo (S776), Sam's session, at its Dec 7 checkpoint. APPLIED through execute_sql
-- (two calls, 2026-12-07 ~12:20Z), each row logged in cpl_memory_log as action 'create' with note
-- 'checkpoint S776 Dec 7: <slug>'. 7 rows:
--   r-prompt-bot-link-blue-stays-sam-2026-12-06        decision  verified (Sam, 5:51 PM PT Dec 6)
--   d-priority-list-drops-job-when-nothing-awaits-sam-s776  decision  verified (COBIx No blockers + Clarity)
--   m-exhibit-subject-corrections-live-s776            milestone verified (live SELECT 83/83)
--   f-session-proxy-refuses-branch-delete-s776         fact      proposed
--   d-priority-list-cobi-working-addendum-clarity-s776 decision  proposed
--   p-crlive-success-skips-redraw-after-error-s776     pitfall   proposed
--   f-cpl-proxy-trigger-redeployed-2026-12-06          fact      proposed
--
-- ROLLBACK (memory rows are INSERT-only; remove by slug):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where slug in (
--     'r-prompt-bot-link-blue-stays-sam-2026-12-06','d-priority-list-drops-job-when-nothing-awaits-sam-s776',
--     'm-exhibit-subject-corrections-live-s776','f-session-proxy-refuses-branch-delete-s776',
--     'd-priority-list-cobi-working-addendum-clarity-s776','p-crlive-success-skips-redraw-after-error-s776',
--     'f-cpl-proxy-trigger-redeployed-2026-12-06'));
--   delete from public.cpl_memory where slug in (<same 7 slugs>);

-- VERIFY: expect 7 rows, 1 create each.
select m.slug, m.kind, m.status, count(l.id) filter (where l.action = 'create') as creates
from public.cpl_memory m left join public.cpl_memory_log l on l.memory_id = m.id
where m.slug in ('r-prompt-bot-link-blue-stays-sam-2026-12-06','d-priority-list-drops-job-when-nothing-awaits-sam-s776',
  'm-exhibit-subject-corrections-live-s776','f-session-proxy-refuses-branch-delete-s776',
  'd-priority-list-cobi-working-addendum-clarity-s776','p-crlive-success-skips-redraw-after-error-s776',
  'f-cpl-proxy-trigger-redeployed-2026-12-06')
group by m.slug, m.kind, m.status order by m.slug;
