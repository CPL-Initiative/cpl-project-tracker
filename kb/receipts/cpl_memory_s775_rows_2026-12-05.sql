-- cpl_memory rows for SkyQuokka (S775), Sam's session, 2026-12-05. APPLIED by the S775 conductor through the Supabase MCP
-- (2026-12-05T01:17Z), before this checkpoint; this file records them, it does not re-run them.
-- 5 rows, author 'SkyQuokka (S775)', status proposed; each logged in cpl_memory_log as action 'create'.
--   p-reader-resolves-folded-disciplines-s775      pitfall   a reader keyed by canonical discipline must resolve folded alternates (#4200)
--   f-bakersfield-art-code-only-allow-s775         fact      Bakersfield "Art - ART" files ART as Art via CODE_ONLY_ALLOW (#4202)
--   f-marin-reader-miss-premise-stale-s775         fact      Marin's reader-miss hunt row was stale when written (#4202)
--   f-standalone-nc-still-zero-2026-12-05-s775     fact      NOCE, SDCCE, Calbright 0 exhibits in MAP (hunt-nc-standalone-institutions-map-zero)
--   d-pin-follow-up-left-to-night-run-s775         decision  the pin follow-up stays with the night routine
-- The row text lives in the table. No row is superseded. Every summary_chars must read at most 400.
-- ROLLBACK (by slug):
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where slug in ('p-reader-resolves-folded-disciplines-s775', 'f-bakersfield-art-code-only-allow-s775', 'f-marin-reader-miss-premise-stale-s775', 'f-standalone-nc-still-zero-2026-12-05-s775', 'd-pin-follow-up-left-to-night-run-s775'));
--   delete from public.cpl_memory where slug in ('p-reader-resolves-folded-disciplines-s775', 'f-bakersfield-art-code-only-allow-s775', 'f-marin-reader-miss-premise-stale-s775', 'f-standalone-nc-still-zero-2026-12-05-s775', 'd-pin-follow-up-left-to-night-run-s775');
-- VERIFY (one execute_sql call; expect 5 rows, status proposed, summary_chars at most 400, creates 1 each):
select m.slug, m.kind, m.status, m.author, length(m.summary) as summary_chars,
       count(l.id) filter (where l.action = 'create') as creates
from public.cpl_memory m left join public.cpl_memory_log l on l.memory_id = m.id
where m.slug in ('p-reader-resolves-folded-disciplines-s775', 'f-bakersfield-art-code-only-allow-s775', 'f-marin-reader-miss-premise-stale-s775', 'f-standalone-nc-still-zero-2026-12-05-s775', 'd-pin-follow-up-left-to-night-run-s775')
group by m.slug, m.kind, m.status, m.author, m.summary order by m.slug;
