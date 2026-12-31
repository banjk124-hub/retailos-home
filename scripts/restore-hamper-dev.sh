#!/usr/bin/env bash
set -euo pipefail
set +x

: "${HAMPER_RESTORE_DB_URL:?Set HAMPER_RESTORE_DB_URL to the DEV direct database URL}"
: "${HAMPER_RESTORE_AGE_IDENTITY_FILE:?Set HAMPER_RESTORE_AGE_IDENTITY_FILE to the local private age identity file}"
: "${HAMPER_RESTORE_BACKUP_FILE:?Set HAMPER_RESTORE_BACKUP_FILE to the selected data .dump.age file}"
: "${HAMPER_RESTORE_DELETION_LEDGER_FILE:?Set HAMPER_RESTORE_DELETION_LEDGER_FILE to the latest deletion-ledger .age file}"

EXPECTED_PROJECT_REF="vaqljqzriyhcdudpfupk"
case "$HAMPER_RESTORE_DB_URL" in
  *"db.${EXPECTED_PROJECT_REF}.supabase.co"*) ;;
  *) echo "Restore URL is not the approved DEV project. Refusing to continue." >&2; exit 1 ;;
esac
[[ -r "$HAMPER_RESTORE_AGE_IDENTITY_FILE" ]] || { echo "Private age identity file is not readable." >&2; exit 1; }
[[ -f "$HAMPER_RESTORE_BACKUP_FILE" ]] || { echo "Encrypted business backup file does not exist." >&2; exit 1; }
[[ -f "$HAMPER_RESTORE_DELETION_LEDGER_FILE" ]] || { echo "Encrypted deletion-ledger file does not exist." >&2; exit 1; }

identity_mode="$(stat -c '%a' "$HAMPER_RESTORE_AGE_IDENTITY_FILE")"
[[ "$identity_mode" == "600" ]] || { echo "Set the age private identity permissions to 600 before restore." >&2; exit 1; }

printf 'Target project: %s\n' "$EXPECTED_PROJECT_REF"
printf 'This replaces six Hamper tables and the deletion replay ledger.\n'
printf 'The latest deletion-ledger snapshot is required so deleted Customers cannot return.\n'
read -r -p 'Type RESTORE DEV HAMPER DATA to proceed: ' confirmation
[[ "$confirmation" == "RESTORE DEV HAMPER DATA" ]] || { echo "Restore cancelled."; exit 1; }

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT
dump="$tmp_dir/hamper-dev.dump"
ledger_dump="$tmp_dir/hamper-customer-deletions.dump"
restore_sql="$tmp_dir/restore-data.sql"
ledger_sql="$tmp_dir/restore-deletions.sql"
restore_tx="$tmp_dir/restore-transaction.sql"

age -d -i "$HAMPER_RESTORE_AGE_IDENTITY_FILE" -o "$dump" "$HAMPER_RESTORE_BACKUP_FILE"
age -d -i "$HAMPER_RESTORE_AGE_IDENTITY_FILE" -o "$ledger_dump" "$HAMPER_RESTORE_DELETION_LEDGER_FILE"
pg_restore --list "$dump" > "$tmp_dir/archive.list"
pg_restore --list "$ledger_dump" > "$tmp_dir/deletion-ledger.list"
for table in hamper_customers hamper_contexts hamper_gift_sets hamper_product_lines hamper_mutations hamper_audit_log; do
  grep -q "$table" "$tmp_dir/archive.list" || { echo "Business backup misses table $table." >&2; exit 1; }
done
grep -q "hamper_customer_deletions" "$tmp_dir/deletion-ledger.list" || {
  echo "Deletion-ledger backup misses its replay table." >&2
  exit 1
}
pg_restore --data-only --inserts --no-owner --no-acl --exit-on-error --file="$restore_sql" "$dump"
pg_restore --data-only --inserts --no-owner --no-acl --exit-on-error --file="$ledger_sql" "$ledger_dump"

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
-- Replay Customer deletion markers in FK order because triggers (including FK
-- cascade and Realtime) remain suppressed for the whole restore transaction.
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

psql -X -v ON_ERROR_STOP=1 --dbname="$HAMPER_RESTORE_DB_URL" --file="$restore_tx"
counts="$(psql -X -v ON_ERROR_STOP=1 --dbname="$HAMPER_RESTORE_DB_URL" -At -c "select pg_catalog.jsonb_build_object('customers',(select count(*) from public.hamper_customers),'contexts',(select count(*) from public.hamper_contexts),'giftSets',(select count(*) from public.hamper_gift_sets),'productLines',(select count(*) from public.hamper_product_lines))::text")"
printf 'Hamper DEV restore committed. Verified table counts: %s\n' "$counts"
printf 'The restore intentionally emitted no Realtime event. Have active devices reconnect or foreground the app to fetch the authoritative Picked List snapshot.\n'
