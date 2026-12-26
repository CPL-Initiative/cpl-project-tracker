-- Undo of 2026-12-26_s879_rule_reader_signed_in.sql: the function answers exactly the callers it answered before (anon, authenticated, service_role; never PUBLIC, read live 2026-12-26).
grant execute on function public.cobi_rls_gates() to anon, authenticated, service_role;
