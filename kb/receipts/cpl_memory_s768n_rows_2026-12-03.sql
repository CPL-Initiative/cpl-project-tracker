-- cpl_memory rows for the S768n night run (the CPL Queue routine's 06:12Z firing of 2026-12-03): the light checkpoint.
-- 3 rows: one pitfall, one finding, one decision. INSERT ... ON CONFLICT (slug) DO NOTHING, status 'proposed',
-- author 'S768n night run'; every summary is 400 characters or fewer.
-- APPLIED 2026-12-03 by the run through execute_sql; the read-back is the last statement.
-- ROLLBACK:
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'S768n night run' and slug in ('p-nightly-sync-reddens-tests-pinning-presync-data-s768n','f-paid-read-needs-free-capture-first-s768n','d-held-rule-wrong-accept-stays-held-s768n'));
--   delete from public.cpl_memory where author = 'S768n night run' and slug in ('p-nightly-sync-reddens-tests-pinning-presync-data-s768n','f-paid-read-needs-free-capture-first-s768n','d-held-rule-wrong-accept-stays-held-s768n');

insert into public.cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date,related) values
('p-nightly-sync-reddens-tests-pinning-presync-data-s768n','pitfall','A test that pins committed data from before a person''s save goes red at the nightly sync','2026-12-03: the daily dashboard run (929d59c1) carried Sam''s Dec 2 saves into held_subject_codes.json, coci_curation.json and the subject recommendations, and four tests that pinned the earlier state turned main red (#4112). A PR that records a live save also updates, or fixtures, every test reading the files the sync will rebuild.','{tests,nightly-sync,main-red,pitfall}','proposed','docs/session_768_handoff.md',null,null,'S768n night run','2026-12-03','{}'),
('f-paid-read-needs-free-capture-first-s768n','fact','Item 1''s paid read needs a free capture first: only= refuses a run naming a program with no text','2026-12-03: Allan Hancock''s paid read 46984555809 failed after a 2 h 37 m capture; 15 of its 20 pinned programs had no text and only= refuses the whole run. sources_from takes only the capture filed on the branch, never a failed run''s artifact (47055452579). So: a free capture (extract=0) on a sibling branch, then a paid read naming the programs that have text.','{program-requirements,item1,paid-read,finding}','proposed','docs/session_768_handoff.md',null,null,'S768n night run','2026-12-03','{}'),
('d-held-rule-wrong-accept-stays-held-s768n','decision','A confidence rule with a wrong auto-accept stays held and gets a hunt row; applied rules stay at zero','2026-12-03, the S768n run, on #4112 (waits on COBIx): check 6 of ccr_confidence_rules_test.py requires zero wrong auto-accepts from the rules run() applies, requires any rule with a wrong one to be in HELD_RULES, and requires its hunt row. Rule W accepts Kinesiology for KINE M1663, which Sam moved to Nutritional Science/Dietetics; W stays held (hunt-courses-rule-w-wrong-accept).','{skyview,confidence-rules,rule-w,decision}','proposed','docs/session_768_handoff.md',null,null,'S768n night run','2026-12-03','{}')
on conflict (slug) do nothing;

insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'S768n night run', 'create', 'S768n night run light checkpoint (2026-12-03)', to_jsonb(m)
from public.cpl_memory m where m.slug in ('p-nightly-sync-reddens-tests-pinning-presync-data-s768n','f-paid-read-needs-free-capture-first-s768n','d-held-rule-wrong-accept-stays-held-s768n')
  and m.author = 'S768n night run'
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');

select json_agg(json_build_object('slug', slug, 'kind', kind, 'status', status, 'summary_len', length(summary)) order by slug)
from public.cpl_memory where slug in ('p-nightly-sync-reddens-tests-pinning-presync-data-s768n','f-paid-read-needs-free-capture-first-s768n','d-held-rule-wrong-accept-stays-held-s768n') and author = 'S768n night run';
