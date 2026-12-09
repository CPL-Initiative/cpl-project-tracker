-- DRAFTED, NOT RUN. The S787 conductor runs it through the Supabase MCP and records the result on this line.
-- cpl_memory rows for SkyOsprey (S787, Sam's session, 2026-12-09), the Rule 9 checkpoint's step 10, prepared by the documents worker.
-- INSERT ... ON CONFLICT (slug) DO NOTHING, then the cpl_memory_log append, then the verify (one call, three statements).
-- Five rows: two session decisions, one pitfall, one risk and one question for Sam (all proposed; Sam spoke no
-- verbatim words this run that the brief carries). Every summary at most 400 characters.
-- ROLLBACK (by slug; never delete by author):
-- delete from cpl_memory_log where memory_id in (select id from cpl_memory where slug in
--   ('d-sierra-library-text-fallback-s787','d-deploy-without-salt-s787','p-load-receipt-commit-starts-no-test-s787',
--    'r-sierra-smoke-7t-7v-failing-s787','q-cpl-chat-quota-salt-unset-s787'));
-- delete from cpl_memory where slug in (same list);
insert into cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date) values
('d-sierra-library-text-fallback-s787','decision','Sierra matches a hosted library piece by its page text when titles and topics miss','#4462 (00224e05): when no library piece matches on title, for_name or topics, a hosted piece whose page text holds the question''s longest distinctive word run (3+ words, 2 distinct) matches; libraryCut keeps opening 40%, passage 35%, end 25%. Cause: an LA consortium card at char ~37,400 of a 67,495-char page, cut to opening and end. Notes #4464 merged.',array['sierra','library','retrieval'],'proposed','#4462; docs/kb-notes/methodology-a-long-page-is-read-at-the-passage-the-question-names.md',null,null,'SkyOsprey (S787)','2026-12-09'),
('d-deploy-without-salt-s787','decision','Sierra''s hardening deployed before CPL_CHAT_QUOTA_SALT was set, to make the 11 AM ELL IET presentation','cpl-chat-deploy.yml run 48368410611 (18:10Z 2026-12-09) took #4451''s hardening and #4462 live. The MCP secret prompt asks Sam to enter the salt in the dashboard and timed out at ~17:35Z. The daily digest stays unsalted until he sets it; then redeploy. Hunt row on #4466.',array['sierra','security','deploy'],'proposed','#4451; #4462; run 48368410611',null,null,'SkyOsprey (S787)','2026-12-09'),
('p-load-receipt-commit-starts-no-test-s787','pitfall','A load workflow''s receipt commit starts no test; the live-SELECT push is the next real change','course-outcomes-load commits its receipt as github-actions, and those test runs read action_required, so the PR has no green test on its head. The session''s push of the live SELECT onto the receipt is the next real change branch_policy asks for. Keep the receipt''s indent=1 JSON so that diff stays small. Seen on #4458 (Delta) and #4459 (MPC).',array['course-outcomes','loads','ci','branch-policy'],'proposed','#4458; #4459',null,null,'SkyOsprey (S787)','2026-12-09'),
('r-sierra-smoke-7t-7v-failing-s787','risk','Sierra''s deploy smoke fails 7t and 7v, with no baseline','Run 48368410611''s smoke failed two checks #4462 did not touch: 7t (an anon read shows Cerritos control_number 42158 up_to 38.0, expected 31.5: the ROEP display build is not applied) and 7v (a follow-up answer used the inside term COCI). Earlier deploys skipped smoke, so there is no baseline. Hunt rows on #4466, recheck 2026-12-10.',array['sierra','smoke','roep'],'proposed','run 48368410611; #4466',null,null,'SkyOsprey (S787)','2026-12-09'),
('q-cpl-chat-quota-salt-unset-s787','question','Waiting on Sam: set CPL_CHAT_QUOTA_SALT in the Supabase dashboard','The salt for Sierra''s per-IP quota hash is not set: the MCP''s create_edge_function_secret asks Sam to enter the value himself, and its prompt timed out unanswered at ~17:35Z 2026-12-09. Until he sets it the daily digest is unsalted; then one deploy also ships #4464; check an allowed origin, a refused lookalike and the quota count.',array['sierra','security','needs-sam'],'proposed','#4451; #4466',null,null,'SkyOsprey (S787)','2026-12-09')
on conflict (slug) do nothing;
insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'SkyOsprey (S787)', 'create', 'checkpoint auto-write (S787, 2026-12-09)', to_jsonb(m)
from public.cpl_memory m where m.slug in
  ('d-sierra-library-text-fallback-s787','d-deploy-without-salt-s787','p-load-receipt-commit-starts-no-test-s787',
   'r-sierra-smoke-7t-7v-failing-s787','q-cpl-chat-quota-salt-unset-s787')
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');
select m.slug, count(l.id) filter (where l.action = 'create') as creates
from public.cpl_memory m left join public.cpl_memory_log l on l.memory_id = m.id
where m.slug in
  ('d-sierra-library-text-fallback-s787','d-deploy-without-salt-s787','p-load-receipt-commit-starts-no-test-s787',
   'r-sierra-smoke-7t-7v-failing-s787','q-cpl-chat-quota-salt-unset-s787')
group by m.slug order by m.slug;
