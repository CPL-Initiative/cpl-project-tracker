-- S768 (SkyBilby), 2026-12-03 ~05:25Z: three cpl_memory writes, logged in cpl_memory_log.
-- 1. INSERT r-vault-prs-auto-merge-sam-2026-12-03 (Sam in session: "Merge and Chang the vault rule to auto merge").
insert into public.cpl_memory (slug, kind, status, title, summary, source, tags, event_date, author, verified_by)
values ('r-vault-prs-auto-merge-sam-2026-12-03','decision','verified','Sam: vault PRs auto-merge',
 'Sam, Dec 3 (S768): "Merge and Chang the vault rule to auto merge." The session that opens a samueltlee/CPLBrain PR squash-merges it right after the push, once any checks pass; no review, no go. Replaces r-vault-notes-merge-on-checks-sam-2026-11-21.',
 'Sam, 2026-12-03, in session S768', array['vault','cplbrain','merge','branch-policy'], '2026-12-03', 'SkyBilby (S768)', 'Sam Lee')
on conflict (slug) do nothing;
-- 2. SUPERSEDE r-vault-notes-merge-on-checks-sam-2026-11-21 (Sam replaced it explicitly). BEFORE: status 'verified'.
update public.cpl_memory set status = 'superseded' where slug = 'r-vault-notes-merge-on-checks-sam-2026-11-21' and status = 'verified';
-- 3. UPDATE r-sierra-ghost-delete-89-sam-2026-12-02 (COBIx on #4109, item 1: no record of a Dec 2 reconfirmation).
-- BEFORE summary: Sam confirmed Dec 2 (via COBIx) that Sheet 183 card 6 "delete" covers the 89 chatbox_credentials ghost rows (3,039 live vs 2,950 titles). Apply from a committed reviewed plan (chatbox-ghost-delete.yml, confirm_count=89, allow_unaliased=false) after COBIx checks it, between daily rebuilds.
-- BEFORE source: Sam, 2026-12-02, relayed by COBIx
update public.cpl_memory set
 summary = 'Sheet 183 card 6 (Nov 12) "delete" covers the 89 chatbox_credentials ghost rows (3,039 live vs 2,950 titles); COBIx read that scope Dec 2. Apply from a committed reviewed plan (chatbox-ghost-delete.yml, confirm_count=89, allow_unaliased=false) after COBIx checks it, between daily rebuilds.',
 source = 'Sam, Sheet 183 card 6, 2026-11-12; scope read by COBIx 2026-12-02'
where slug = 'r-sierra-ghost-delete-89-sam-2026-12-02' and source = 'Sam, 2026-12-02, relayed by COBIx';
-- ROLLBACK: delete from public.cpl_memory where slug = 'r-vault-prs-auto-merge-sam-2026-12-03' and author = 'SkyBilby (S768)';
--   update public.cpl_memory set status = 'verified' where slug = 'r-vault-notes-merge-on-checks-sam-2026-11-21';
--   restore 3 from the BEFORE lines above.
-- VERIFY:
select slug, status, source from public.cpl_memory where slug in ('r-vault-prs-auto-merge-sam-2026-12-03','r-vault-notes-merge-on-checks-sam-2026-11-21','r-sierra-ghost-delete-89-sam-2026-12-02');
