-- S768 (SkyBilby), 2026-12-03: one guarded UPDATE to cpl_memory, COBIx on #4103 item 5.
-- Sam's 4:23 PM PT Dec 2 approval covers the Credit-label fold only; no record holds his words on Isolate's drop targets.
-- The row is human-verified, so this changes its attribution explicitly (CLAUDE.md Rule 8) and keeps his 3:45 PM words.
-- BEFORE (summary): Sam, Dec 2 3:45 PM PT: college filter on SkyView for courses and exhibits, Highlight default plus Isolate, mode in the URL. 4:23 PM PT: Isolate keeps drop targets faded while carrying; "X Credit" labels fold into "X" where both exist. Shipped PR 4099.
-- BEFORE (source): Sam, 2026-12-02 3:45 and 4:23 PM PT, relayed by COBIx
update public.cpl_memory
   set summary = 'Sam, Dec 2 3:45 PM PT: college filter on SkyView for courses and exhibits, Highlight default plus Isolate, mode in the URL. 4:23 PM PT: "X Credit" labels fold into "X" where both exist (North Orange and San Diego continuing education). Isolate keeping drop targets faded while carrying is from COBIx''s review of #4099 (notes/20261202-skyview-4099-fixes.md item 1), Sam to confirm. Shipped PR 4099.',
       source = 'Sam, 2026-12-02 3:45 and 4:23 PM PT, relayed by COBIx; the drop-target line is COBIx''s review of #4099 (corrected by S768)'
 where slug = 'r-skyview-college-filter-sam-2026-12-02'
   and summary like 'Sam, Dec 2 3:45 PM PT: college filter on SkyView%4:23 PM PT: Isolate keeps drop targets faded%';
-- ROLLBACK: update public.cpl_memory set summary = '<BEFORE summary above>', source = 'Sam, 2026-12-02 3:45 and 4:23 PM PT, relayed by COBIx' where slug = 'r-skyview-college-filter-sam-2026-12-02';
-- VERIFY:
select slug, summary, source from public.cpl_memory where slug = 'r-skyview-college-filter-sam-2026-12-02';

-- SECOND UPDATE, ~04:30Z: Sam ruled the drop targets himself at 8:16 PM PT Dec 2 (relayed by COBIx), so the row is
-- split by time: Credit-label fold 4:23 PM, Isolate drop targets 8:16 PM. Logged in cpl_memory_log.
-- BEFORE (source): Sam, 2026-12-02 3:45 and 4:23 PM PT, relayed by COBIx; the drop-target line is COBIx's review of #4099 (corrected by S768)
update public.cpl_memory
   set summary = 'Sam, Dec 2 3:45 PM PT: college filter on SkyView for courses and exhibits, Highlight default plus Isolate, mode in the URL. 4:23 PM PT: "X Credit" labels fold into "X" where both exist (North Orange and San Diego continuing education). 8:16 PM PT: Isolate keeps drop targets drawn, faded, while a course is carried. Shipped PR 4099 and PR 4105.',
       source = 'Sam, 2026-12-02 3:45, 4:23 and 8:16 PM PT, relayed by COBIx'
 where slug = 'r-skyview-college-filter-sam-2026-12-02' and source like '%corrected by S768%';
-- ROLLBACK of both: restore the first BEFORE values at the top of this file.
