-- RUN 2026-12-09 ~17:25Z by the S786 conductor through the Supabase MCP. Verify: six rows created with one log create each; m-mapped-remint-applied-s786 already existed (filed earlier in S786, kept as is: ON CONFLICT DO NOTHING; its earlier log entry predates this receipt).
-- cpl_memory rows for SkyFalcon (S786, Sam's session, 2026-12-09), the Rule 9 checkpoint's step 10, prepared by the documents worker.
-- INSERT ... ON CONFLICT (slug) DO NOTHING, then the cpl_memory_log append, then the verify (one call, three statements).
-- Seven rows: one milestone, two pitfalls, two facts, one session decision (proposed) and Sam's go relayed by COBIx
-- (proposed: the brief carries no verbatim words). Every summary at most 400 characters.
-- ROLLBACK (by slug; never delete by author):
-- delete from cpl_memory_log where memory_id in (select id from cpl_memory where slug in
--   ('m-mapped-remint-applied-s786','p-remint-rebuild-skyview-same-pr-s786','p-ci-fails-falling-check-count-s786',
--    'f-mapped-readiness-card-s786','f-collect-jan15-rates-s786','d-load-line-on-claude-branch-s786',
--    'sam-sierra-hardening-deploy-go-2026-12-09'));
-- delete from cpl_memory where slug in (same list);
insert into cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date) values
('m-mapped-remint-applied-s786','milestone','The mapped re-mint is applied: 564 M-IDs pinned, DENT M1105 and COMP M1038 split','#4445 (dry run #4443, COBIx #4419): kb/_mapped_remint.py pins 564 mapped M-IDs (kb/reference/mapped_mids.json). DENT M1105 keeps dental hygiene; nursing/LVN to NRSR M1298; Glendale EMS 242, SBVC HUMSV 133, Santa Rosa PHT 155 to PHMT M1105. COMP M1038 keeps C++; C and C# to COMP M1115/M1116. Pierce''s 2 articulations moved; supabase-rekey 48329080621 moved 0 pairs.',array['m-id','remint','mapped-remint','common-subjects-reference'],'proposed','#4445; kb/mapped_remint_out/2026-12-09/',null,null,'SkyFalcon (S786)','2026-12-09'),
('p-remint-rebuild-skyview-same-pr-s786','pitfall','A re-mint that moves articulations or adds an island rebuilds the SkyView payloads in the same PR','#4445 moved articulations and split two M-IDs without rebuilding SkyView; main was red about two hours until #4454. Rebuild prototype/ccr_cpl.json, ccr_universe.json, ccr_universe_cid.json, ccr_universe_members.json, ccr_sky.json (kb/_build_ccr_sky.py) and kb/_build_side_by_side.py output, and run every tests/ccr_* test (JS and Python), before landing.',array['m-id','remint','skyview','fixes-main'],'proposed','#4454; docs/coursecontrolnumber_remint.md',null,null,'SkyFalcon (S786)','2026-12-09'),
('p-ci-fails-falling-check-count-s786','pitfall','CI fails a test whose check count falls: never make a check skip, give it a synthetic case','When a re-mint moves the data a test reads, a check that skips lowers the count and CI''s runner fails it. #4454 ran the shared-key check on a synthetic Citrus and Desert key instead (its live count fell from 1,652 to 330) and let the false-college check accept a payload the build already cleaned (110 pinned Citrus rows dropped).',array['tests','ci','skyview'],'proposed','#4454',null,null,'SkyFalcon (S786)','2026-12-09'),
('f-mapped-readiness-card-s786','fact','The Ready-to-remint-as-mapped card counts eligible members only; only paired outlines count toward the bar','#4444: kb/_mid_mapped_readiness.py builds kb/status/mapped_remint_readiness.json on main. After the mapped re-mint: ready 552, pool 2,622, needs text 1,243, held 827 (711 weak agreement, 62 over-merge, 54 split), 202 on the bar. Hunt row hunt-courses-outlines-not-in-pairs, recheck 2026-12-16.',array['m-id','mapped-remint','commons','readiness'],'proposed','#4444',null,null,'SkyFalcon (S786)','2026-12-09'),
('f-collect-jan15-rates-s786','fact','At observed rates no collection type closes by Jan 15; weekly targets proposed on #4453','Plan for Sam''s collect-by-Jan-15 target (#4453, comment 7558313258): programs about 1,050 of 1,572 left; PLOs 91 to 93%; the SLO and objective gap is 76% at 45 colleges with no source. Proposed weekly targets: 300 programs, 8,000 SLO and objective courses, 900 PLOs; seven night-run config follow-ups listed there.',array['collection','program-requirements-harvest','commons','course-outcomes'],'proposed','#4453 comment 7558313258',null,null,'SkyFalcon (S786)','2026-12-09'),
('d-load-line-on-claude-branch-s786','decision','Outline loads: the .load line is pushed on each claude branch, Delta before Monterey Peninsula','S786 conductor: Delta (#4447, 1,469 courses, 3,775 SLOs, confidence 90) and Monterey Peninsula (#4452, 2,989 SLOs, 7,928 objectives, confidence 85; ENGL 2 and POLS 90 held; five courses with SLOs only in older files not loaded) push the .load line on their claude branches, the workflow''s designed path, Delta first.',array['course-outcomes','loads','program-requirements-harvest'],'proposed','#4447; #4452',null,null,'SkyFalcon (S786)','2026-12-09'),
('sam-sierra-hardening-deploy-go-2026-12-09','decision','Sam''s go: deploy Sierra''s hardening after #4451 merges','Sam''s go, relayed by COBIx on #4451 at 8:15 AM PT 2026-12-09 (no verbatim words in the session record): after #4451 merges, set CPL_CHAT_QUOTA_SALT, dispatch cpl-chat-deploy.yml, verify an allowed origin replies, a lookalike is refused and the quota increments, and post the result on #4451. #4451: origin allowlist, caps 150 per IP hash and 600 a day, redaction, 90-day retention.',array['sierra','security','cpl-chat','sierra-retrieval-corpus'],'proposed','#4451 (COBIx relay)','Sam (relayed by COBIx)',null,'SkyFalcon (S786)','2026-12-09')
on conflict (slug) do nothing;
insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'SkyFalcon (S786)', 'create', 'checkpoint auto-write (S786, 2026-12-09)', to_jsonb(m)
from public.cpl_memory m where m.slug in
  ('m-mapped-remint-applied-s786','p-remint-rebuild-skyview-same-pr-s786','p-ci-fails-falling-check-count-s786',
   'f-mapped-readiness-card-s786','f-collect-jan15-rates-s786','d-load-line-on-claude-branch-s786',
   'sam-sierra-hardening-deploy-go-2026-12-09')
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');
select m.slug, count(l.id) filter (where l.action = 'create') as creates
from public.cpl_memory m left join public.cpl_memory_log l on l.memory_id = m.id
where m.slug in
  ('m-mapped-remint-applied-s786','p-remint-rebuild-skyview-same-pr-s786','p-ci-fails-falling-check-count-s786',
   'f-mapped-readiness-card-s786','f-collect-jan15-rates-s786','d-load-line-on-claude-branch-s786',
   'sam-sierra-hardening-deploy-go-2026-12-09')
group by m.slug order by m.slug;
