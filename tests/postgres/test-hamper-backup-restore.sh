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
deletions_dump="$tmp_dir/hamper-customer-deletions.dump"
deletions_encrypted="$tmp_dir/hamper-customer-deletions.dump.age"
deletions_decrypted="$tmp_dir/hamper-customer-deletions.restored.dump"
private_identity="$tmp_dir/age.identity"
restore_sql="$tmp_dir/restore-data.sql"
ledger_sql="$tmp_dir/restore-deletions.sql"
restore_tx="$tmp_dir/restore-transaction.sql"

tables=(
  "--table=public.hamper_customers"
  "--table=public.hamper_contexts"
  "--table=public.hamper_gift_sets"
  "--table=public.hamper_product_lines"
  "--table=private.hamper_mutations"
  "--table=private.hamper_audit_log"
)

# Simulate a Customer that existed in an older backup but was deleted later.
# Its PII is present only in the business dump; the deletion ledger contains IDs only.
psql -X -v ON_ERROR_STOP=1 <<'SQL'
insert into public.hamper_customers (
  id,customer_name,customer_phone,created_by,updated_by
) values (
  '70000000-0000-4000-8000-000000000001',
  'Backup Replay Fixture','0900000000',
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001'
);
insert into private.hamper_customer_deletions(request_id,customer_id,deleted_at,deleted_by)
values(
  '80000000-0000-4000-8000-000000000001',
  '70000000-0000-4000-8000-000000000001',
  now(),
  '10000000-0000-4000-8000-000000000001'
);
SQL

count_sql="select
  (select count(*) from public.hamper_customers),
  (select count(*) from public.hamper_contexts),
  (select count(*) from public.hamper_gift_sets),
  (select count(*) from public.hamper_product_lines),
  (select count(*) from private.hamper_mutations),
  (select count(*) from private.hamper_audit_log),
  (select count(*) from private.hamper_customer_deletions)"
before_counts="$(psql -X -v ON_ERROR_STOP=1 -At -F '|' -c "$count_sql")"
events_before="$(psql -X -v ON_ERROR_STOP=1 -At -c "select count(*) from realtime.messages where topic='retailos:hamper:store:v1'")"

pg_dump --dbname="postgresql://${PGUSER}:${PGPASSWORD}@${PGHOST}:${PGPORT}/${PGDATABASE}" \
  --data-only --format=custom --compress=9 --no-owner --no-acl "${tables[@]}" \
  --file="$backup"
pg_dump --dbname="postgresql://${PGUSER}:${PGPASSWORD}@${PGHOST}:${PGPORT}/${PGDATABASE}" \
  --data-only --format=custom --compress=9 --no-owner --no-acl \
  --table=private.hamper_customer_deletions --file="$deletions_dump"

dump_size="$(stat -c '%s' "$backup")"
[[ "$dump_size" -gt 0 ]] || { echo "Backup archive is empty." >&2; exit 1; }
pg_restore --list "$backup" > "$tmp_dir/archive.list"
pg_restore --list "$deletions_dump" > "$tmp_dir/deletion-ledger.list"
for table in hamper_customers hamper_contexts hamper_gift_sets hamper_product_lines hamper_mutations hamper_audit_log; do
  grep -q "$table" "$tmp_dir/archive.list" || { echo "Backup archive misses table $table." >&2; exit 1; }
done
grep -q "hamper_customer_deletions" "$tmp_dir/deletion-ledger.list" || {
  echo "Deletion-ledger archive misses its replay table." >&2
  exit 1
}

age-keygen -o "$private_identity" >/dev/null 2>&1
recipient="$(sed -n 's/^# public key: //p' "$private_identity" | head -n 1)"
[[ "$recipient" == age1* ]] || { echo "Could not create age test recipient." >&2; exit 1; }

age -r "$recipient" -o "$encrypted" "$backup"
age -r "$recipient" -o "$deletions_encrypted" "$deletions_dump"
age -d -i "$private_identity" -o "$decrypted" "$encrypted"
age -d -i "$private_identity" -o "$deletions_decrypted" "$deletions_encrypted"
cmp --silent "$backup" "$decrypted" || { echo "Encrypted data backup did not round-trip byte-for-byte." >&2; exit 1; }
cmp --silent "$deletions_dump" "$deletions_decrypted" || { echo "Encrypted deletion ledger did not round-trip byte-for-byte." >&2; exit 1; }

pg_restore --data-only --inserts --no-owner --no-acl --exit-on-error --file="$restore_sql" "$decrypted"
pg_restore --data-only --inserts --no-owner --no-acl --exit-on-error --file="$ledger_sql" "$deletions_decrypted"

{
  cat <<'SQL'
BEGIN;
SET LOCAL session_replication_role = replica;
TRUNCATE TABLE
  private.hamper_customer_deletions,
  private.hamper_audit_log,
  private.hamper_mutations,
  public.hamper_product_lines,
  public.hamper_gift_sets,
  public.hamper_contexts,
  public.hamper_customers;
SQL
  cat "$restore_sql"
  cat "$ledger_sql"
  cat <<'SQL'
-- Apply tombstones explicitly because all triggers (including FK cascades and
-- Realtime Broadcast) are suppressed during a consistent restore transaction.
DELETE FROM public.hamper_product_lines pl
USING public.hamper_gift_sets gs, public.hamper_contexts h, private.hamper_customer_deletions d
WHERE pl.gift_set_id=gs.id AND gs.context_id=h.id AND h.customer_id=d.customer_id;
DELETE FROM public.hamper_gift_sets gs
USING public.hamper_contexts h, private.hamper_customer_deletions d
WHERE gs.context_id=h.id AND h.customer_id=d.customer_id;
DELETE FROM public.hamper_contexts h
USING private.hamper_customer_deletions d
WHERE h.customer_id=d.customer_id;
DELETE FROM public.hamper_customers c
USING private.hamper_customer_deletions d
WHERE c.id=d.customer_id;
SET LOCAL session_replication_role = origin;
COMMIT;
SQL
} > "$restore_tx"

psql -X -v ON_ERROR_STOP=1 --file="$restore_tx"
after_counts="$(psql -X -v ON_ERROR_STOP=1 -At -F '|' -c "$count_sql")"
events_after="$(psql -X -v ON_ERROR_STOP=1 -At -c "select count(*) from realtime.messages where topic='retailos:hamper:store:v1'")"
IFS='|' read -r before_customers before_contexts before_sets before_lines before_mutations before_audit before_deletions <<< "$before_counts"
IFS='|' read -r after_customers after_contexts after_sets after_lines after_mutations after_audit after_deletions <<< "$after_counts"

[[ "$after_customers" -eq "$((before_customers - 1))" ]] || {
  echo "Deletion replay did not remove the Customer found in the older business dump." >&2
  exit 1
}
[[ "$after_contexts" == "$before_contexts" && "$after_sets" == "$before_sets" && "$after_lines" == "$before_lines" ]] || {
  echo "The backup round-trip changed unrelated Context/Gift Set/Product Line data." >&2
  exit 1
}
[[ "$after_mutations" == "$before_mutations" && "$after_audit" == "$before_audit" && "$after_deletions" == "$before_deletions" ]] || {
  echo "The backup round-trip changed mutation, audit or deletion ledger rows." >&2
  exit 1
}
customer_reappeared="$(psql -X -v ON_ERROR_STOP=1 -At -c "select count(*) from public.hamper_customers where id='70000000-0000-4000-8000-000000000001'")"
[[ "$customer_reappeared" == "0" ]] || {
  echo "Restore resurrected a Customer that appears in the deletion ledger." >&2
  exit 1
}
[[ "$events_before" == "$events_after" ]] || {
  echo "Restore unexpectedly emitted Realtime invalidations." >&2
  exit 1
}

printf 'HMP encrypted backup/restore and deletion replay contract passed. Dump bytes: %s. Customer deletion replayed; no Realtime event was emitted.\n' "$dump_size"
