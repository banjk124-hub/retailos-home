alter table private.tet_hamper_mutations enable row level security;
revoke all on table private.tet_hamper_mutations from public, anon, authenticated;
