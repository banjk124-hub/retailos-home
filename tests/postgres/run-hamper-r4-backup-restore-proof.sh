#!/usr/bin/env bash
set -euo pipefail
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
PGDATABASE="${PGDATABASE:-postgres}"
export PGPORT PGUSER PGDATABASE
: "${PGHOST:?PGHOST is required}"
: "${PGPASSWORD:?PGPASSWORD is required}"

src_db="hamper_r4_backup_source"
dst_db="hamper_r4_backup_restore"
tmp_dir="$(mktemp -d)"
cleanup() {
  dropdb --if-exists "$src_db" >/dev/null 2>&1 || true
  dropdb --if-exists "$dst_db" >/dev/null 2>&1 || true
  rm -rf "$tmp_dir"
}
trap cleanup EXIT

dropdb --if-exists "$src_db" >/dev/null 2>&1 || true
dropdb --if-exists "$dst_db" >/dev/null 2>&1 || true
createdb "$src_db"
createdb "$dst_db"

psql -v ON_ERROR_STOP=1 -d "$src_db" <<'SQL'
CREATE SCHEMA backup_proof;
CREATE TABLE backup_proof.customers (
  id uuid PRIMARY KEY,
  label text NOT NULL
);
CREATE TABLE backup_proof.contexts (
  id uuid PRIMARY KEY,
  customer_id uuid REFERENCES backup_proof.customers(id) ON DELETE CASCADE
);
INSERT INTO backup_proof.customers VALUES
 ('30000000-0000-0000-0000-000000000001','test-customer');
INSERT INTO backup_proof.contexts VALUES
 ('00000000-0000-0000-0000-000000000031','30000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000032','30000000-0000-0000-0000-000000000001');
SQL

# Export only the authoritative fixture schema, then encrypt before storage.
docker run --rm --network host \
  -e PGPASSWORD="$PGPASSWORD" \
  -v "$tmp_dir:/work" postgres:17 \
  pg_dump -h 127.0.0.1 -p "$PGPORT" -U "$PGUSER" \
  -Fc --no-owner --no-acl -n backup_proof -d "$src_db" -f /work/retailos.dump
openssl rand -hex 32 > "$tmp_dir/backup.pass"
chmod 600 "$tmp_dir/backup.pass"
gpg --batch --yes --pinentry-mode loopback \
  --passphrase-file "$tmp_dir/backup.pass" \
  --symmetric --cipher-algo AES256 \
  --output "$tmp_dir/retailos.dump.gpg" "$tmp_dir/retailos.dump"
gpg --batch --yes --pinentry-mode loopback \
  --passphrase-file "$tmp_dir/backup.pass" \
  --decrypt --output "$tmp_dir/retailos.restored.dump" "$tmp_dir/retailos.dump.gpg"
cmp "$tmp_dir/retailos.dump" "$tmp_dir/retailos.restored.dump"

# A post-backup deletion is committed to a separate non-PII recovery ledger.
psql -v ON_ERROR_STOP=1 -d "$src_db" <<'SQL'
CREATE SCHEMA recovery_ledger;
CREATE TABLE recovery_ledger.customer_deletions (
  customer_id uuid PRIMARY KEY,
  deleted_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
BEGIN;
INSERT INTO recovery_ledger.customer_deletions(customer_id)
VALUES ('30000000-0000-0000-0000-000000000001');
DELETE FROM backup_proof.customers
WHERE id='30000000-0000-0000-0000-000000000001';
COMMIT;
SQL
psql -v ON_ERROR_STOP=1 -At -d "$src_db" \
  -c "SELECT customer_id FROM recovery_ledger.customer_deletions ORDER BY customer_id" \
  > "$tmp_dir/deletions.txt"

# Restore the pre-deletion backup, then replay the external deletion ledger before exposure.
docker run --rm --network host \
  -e PGPASSWORD="$PGPASSWORD" \
  -v "$tmp_dir:/work" postgres:17 \
  pg_restore -h 127.0.0.1 -p "$PGPORT" -U "$PGUSER" \
  --no-owner --no-acl -d "$dst_db" /work/retailos.restored.dump
psql -v ON_ERROR_STOP=1 -d "$dst_db" <<SQL
CREATE SCHEMA recovery_ledger;
CREATE TABLE recovery_ledger.customer_deletions (
  customer_id uuid PRIMARY KEY,
  deleted_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
\\copy recovery_ledger.customer_deletions(customer_id) FROM '$tmp_dir/deletions.txt'
SQL
psql -v ON_ERROR_STOP=1 -d "$dst_db" -c "DELETE FROM backup_proof.customers WHERE id IN (SELECT customer_id FROM recovery_ledger.customer_deletions); DO \$\$ BEGIN IF EXISTS (SELECT 1 FROM backup_proof.customers WHERE id='30000000-0000-0000-0000-000000000001') THEN RAISE EXCEPTION 'restore resurrected a deleted Customer'; END IF; IF EXISTS (SELECT 1 FROM backup_proof.contexts WHERE id IN ('00000000-0000-0000-0000-000000000031','00000000-0000-0000-0000-000000000032')) THEN RAISE EXCEPTION 'restore resurrected dependent Contexts'; END IF; END \$\$;"

echo "R4 encrypted backup/restore and post-backup deletion propagation proof passed."
