-- The Hamper UI now reads App-scoped local cache. Only the full snapshot bootstrap
-- remains as an exceptional recovery path; per-screen and per-detail read RPCs are obsolete.

revoke all on function public.list_tet_hampers() from public, anon, authenticated;
revoke all on function public.get_tet_hamper_detail(uuid) from public, anon, authenticated;

drop function public.list_tet_hampers();
drop function public.get_tet_hamper_detail(uuid);
