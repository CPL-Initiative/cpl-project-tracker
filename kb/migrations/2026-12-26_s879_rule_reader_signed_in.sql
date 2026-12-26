-- The Admin tab's rule reader answers signed-in reviewers (S879; Sam, 2026-12-26: mend what can be mended now). The Admin tab lists which rule guards
-- each table, and it asks only once a reviewer is signed in (admin.js, loadGates). The function now holds to the same rule as the tab.
-- Closed by name as well as from public, as CLAUDE.md Rule 10 (b2) asks. service_role keeps an explicit grant, so no job loses it.
-- Rollback: 2026-12-26_s879_rule_reader_signed_in_rollback.sql
revoke execute on function public.cobi_rls_gates() from public, anon;
grant execute on function public.cobi_rls_gates() to authenticated, service_role;

do $$
begin
  if has_function_privilege('anon', 'public.cobi_rls_gates()', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.cobi_rls_gates()', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.cobi_rls_gates()', 'EXECUTE') then
    raise exception 'the rule reader does not answer the callers this change declares: nothing is applied';
  end if;
end $$;
