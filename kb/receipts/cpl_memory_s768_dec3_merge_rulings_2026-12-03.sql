-- S768 (SkyBilby), 2026-12-03: two cpl_memory rows for Sam's merge rulings of Dec 3 (relayed by COBIx, 5:23 and
-- 5:30 AM PT), each logged in cpl_memory_log as 'create'. INSERT-only, ON CONFLICT DO NOTHING. The 14 older rows these
-- rulings replace or extend get their own receipt PR (the conductor, 2026-12-03, 6:09 AM PT); this file touches none.
-- ROLLBACK:
--   delete from public.cpl_memory_log where memory_id in (select id from public.cpl_memory where author = 'SkyBilby (S768)' and slug in ('r-generated-status-on-main-and-carryover-sam-2026-12-03','r-merge-cleared-prs-as-is-sam-2026-12-03'));
--   delete from public.cpl_memory where author = 'SkyBilby (S768)' and slug in ('r-generated-status-on-main-and-carryover-sam-2026-12-03','r-merge-cleared-prs-as-is-sam-2026-12-03');

insert into public.cpl_memory (slug, kind, title, summary, detail, tags, status, source, verified_by, event_date, author)
values
('r-generated-status-on-main-and-carryover-sam-2026-12-03','decision',
 'Sam: no PR commits a generated status file; the COBIx verdict carries over',
 'Sam, Dec 3, 5:23 AM PT (via COBIx): no PR commits a generated status file; collect_hunts.json joins commons_data.json, its sidecars and priority_items.json, built on main. A No blockers verdict carries over main merges and those rebuilds when the PR''s own diff is unchanged.',
 'His words: "end the review/merge loop." "1. No PR commits a generated status file. collect_hunts.json joins commons_data.json ... PR checks may build it to test it, never commit it." "2. Merge right away. When a PR has green CI and a cobi-cto "Verdict: No blockers on <its current head>", merge it immediately, in arrival order. Don''t re-merge main into cleared PRs pre-emptively." "3. Re-merge main only on a real conflict. A clean main merge (PR''s own diff unchanged) gets an automatic COBIx carry-over clear on the new head; merge on that." "4. Wake on COBIx ... act on it as soon as it lands." Carried out: commons-data-main.yml builds and commits kb/status/collect_hunts.json; the js-tests.yml gate and scripts/check_generated.sh fail a PR that commits it, and the fix restores the merge base''s copy with no main merge; course-outline-census.yml commits it only on main; scripts/pr_change_same.py leaves the generated status files out of a PR''s own change, so scripts/cobix_merge.py carries the verdict over them. Replaces the exact-head reading of r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30 and f-cobix-verdict-carries-only-pure-main-merge-s760. Rule: docs/reference/branch_policy.md, Ending the review/merge loop.',
 array['branch-policy','merge','cobix','generated-files','commons'], 'verified',
 'Sam, 2026-12-03, 5:23 AM PT, relayed by COBIx', 'Sam Lee', '2026-12-03', 'SkyBilby (S768)'),
('r-merge-cleared-prs-as-is-sam-2026-12-03','decision',
 'Sam: merge cleared PRs as they stand',
 'Sam, Dec 3, 5:30 AM PT (via COBIx): merge cleared PRs (green CI, No blockers) as they stand, behind included, no main merge first; no push to a cleared PR; main merged only on a real conflict, pushed once; fix blockers only; a load PR is reviewed once and loads after merge.',
 'His words: "Merge cleared PRs as they stand. If a PR has green CI and a cobi-cto "Verdict: No blockers on <its current head>", merge it now. Don''t merge main into it first. GitHub refuses a merge that really conflicts, and CI on main after each merge catches anything else." "Stop pushing to cleared PRs. Every push moves the head and costs a re-clear. Put follow-up fixes in a new small PR instead of adding commits to a cleared one." "If you must merge main (real conflict only), push once and wait for COBIx''s carry-over comment, usually within minutes. Don''t rebuild generated files in the PR." "Fix blockers only. Keep the diff to the named finding." "Data loads get one test. A load PR''s script and .load step are reviewed once; the load runs after merge. Don''t re-run the reread or re-collect on later pushes." Carried out: scripts/cobix_merge.py merges on clean, unstable or behind (dirty and blocked hold); no cap on open PRs, arrival order; a COR wave loads after its merge, never on the PR branch. Unchanged: green test, one real review per change, the anchored Verdict line, never on silence, blockers or another login, squash, never force-push main, a red main is a stop, only funding figures for colleges wait for Sam, migration PRs merge by hand. Rule: docs/reference/branch_policy.md, Ending the review/merge loop.',
 array['branch-policy','merge','cobix','loads'], 'verified',
 'Sam, 2026-12-03, 5:30 AM PT, relayed by COBIx', 'Sam Lee', '2026-12-03', 'SkyBilby (S768)')
on conflict (slug) do nothing;

insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'SkyBilby (S768)', 'create', 'Sam''s Dec 3 merge rulings (5:23 and 5:30 AM PT), S768 sweep', to_jsonb(m)
from public.cpl_memory m where m.slug in ('r-generated-status-on-main-and-carryover-sam-2026-12-03','r-merge-cleared-prs-as-is-sam-2026-12-03')
  and m.author = 'SkyBilby (S768)'
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');

-- VERIFY:
select json_agg(json_build_object('slug', slug, 'status', status, 'summary_len', length(summary)) order by slug)
from public.cpl_memory where slug in ('r-generated-status-on-main-and-carryover-sam-2026-12-03','r-merge-cleared-prs-as-is-sam-2026-12-03');
