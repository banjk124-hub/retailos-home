#!/usr/bin/env bash
set -euo pipefail

: "${PGHOST:?PGHOST is required}"
: "${PGPASSWORD:?PGPASSWORD is required}"
export PGPORT="${PGPORT:-5432}" PGUSER="${PGUSER:-postgres}" PGDATABASE="${PGDATABASE:-postgres}"

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

backup="$tmp_dir/hamper.dump"
encrypted="$tmp_dir/hamper.dump.age"
decrypted="$tmp_dir/hamper.restored.dump"
private_identity="$tmp_dir/age.identity"
restore_sql="$tmp_dir/restore-data.sql"
restore_tx="$tmp_dir/restore-transaction.sql"

tables=(
  "--table=public.hamper_customers"
  "--table=public.hamper_contexts"
  "--table=public.hamper_gift_sets"
  "--table=public.hamper_product_lines"
  "--table=private.hamper_mutations"
  "--table=private.hamper_audit_log"
)

counts_sql="select pg_catalog.jsonb_build_object(
  'customers',(select count(*) from public.hamper_customers),
  'contexts',(select count(*) from public.hamper_contexts),
  'giftSets',(select count(*) from public.hamper_gift_sets),
  'productLines',(select count(*) from public.hamper_product_lines),
  'mutations',(select count(*) from private.hamper_mutations),
  'audit',(select count(*) from private.hamper_audit_log)
)::text"

before_counts="$(psql -X -v ON_ERROR_STOP=1 -At -c "$counts_sql")"
events_before="$(psql -X -v ON_ERROR_STOP=1 -At -c "select count(*) from realtime.messages where topic='retailos:hamper:store:v1'")"

pg_dump --dbname="postgresql://${PGUSER}:${PGPASSWORD}@${PGHOST}:${PGPORT}/${PGDATABASE}" \
  --data-only --format=custom --compress=9 --no-owner --no-acl "${tables[@]}" \
  --file="$backup"

dump_size="$(stat -c '%s' "$backup")"
[[ "$dump_size" -gt 0 ]] || { echo "Backup archive is empty." >&2; exit 1; }
pg_restore --list "$backup" > "$tmp_dir/archive.list"
for table in hamper_customers hamper_contexts hamper_gift_sets hamper_product_lines hamper_mutations hamper_audit_log; do
  grep -q "$table" "$tmp_dir/archive.list" || { echo "Backup archive misses table $table." >&2; exit 1; }
done

age-keygen -o "$private_identity" >/dev/null 2>&1
recipient="$(sed -n 's/^# public key: //p' "$private_identity" | head -n 1)"
[[ "$recipient" == age1* ]] || { echo "Could not create age test recipient." >&2; exit 1; }

age -r "$recipient" -o "$encrypted" "$backup"
age -d -i "$private_identity" -o "$decrypted" "$encrypted"
cmp --silent "$backup" "$decrypted" || { echo "Encrypted backup did not round-trip byte-for-byte." >&2; exit 1; }

pg_restore --data-only --inserts --no-owner --no-acl --exit-on-error --file="$restore_sql" "$decrypted"

{
  cat <<'SQL'
BEGIN;
SET LOCAL session_replication_role = replica;
TRUNCATE TABLE
  private.hamper_audit_log,
  private.hamper_mutations,
  public.hamper_product_lines,
  public.hamper_gift_sets,
  public.hamper_contexts,
  public.hamper_customers;
SQL
  cat "$restore_sql"
  cat <<'SQL'
SET LOCAL session_replication_role = origin;
COMMIT;
SQL
} > "$restore_tx"

psql -X -v ON_ERROR_STOP=1 --file="$restore_tx"
after_counts="$(psql -X -v ON_ERROR_STOP=1 -At -c "$counts_sql")"
events_after="$(psql -X -v ON_ERROR_STOP=1 -At -c "select count(*) from realtime.messages where topic='retailos:hamper:store:v1'")"

[[ "$before_counts" == "$after_counts" ]] || {
  echo "Restored Hamper table counts differ from the pre-backup snapshot." >&2
  exit 1
}
[[ "$events_before" == "$events_after" ]] || {
  echo "Restore unexpectedly emitted Realtime invalidations." >&2
  exit 1
}

printf 'HMP encrypted backup/restore contract passed. Dump bytes: %s. Hamper counts: %s\n' "$dump_size" "$after_counts"
