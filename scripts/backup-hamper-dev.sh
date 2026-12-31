#!/usr/bin/env bash
set -euo pipefail
set +x

: "${HAMPER_BACKUP_DB_URL:?Set HAMPER_BACKUP_DB_URL as a GitHub Actions secret}"
: "${HAMPER_BACKUP_AGE_RECIPIENT:?Set HAMPER_BACKUP_AGE_RECIPIENT as a GitHub Actions variable}"
: "${HAMPER_R2_ACCESS_KEY_ID:?Set HAMPER_R2_ACCESS_KEY_ID as a GitHub Actions secret}"
: "${HAMPER_R2_SECRET_ACCESS_KEY:?Set HAMPER_R2_SECRET_ACCESS_KEY as a GitHub Actions secret}"

EXPECTED_PROJECT_REF="vaqljqzriyhcdudpfupk"
R2_ACCOUNT_ID="6a02370ec3f6cbba5cfce71f6eddcb55"
R2_BUCKET="retailos-hamper-dev-backups"
R2_ENDPOINT="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
MAX_DUMP_BYTES="${HAMPER_BACKUP_MAX_BYTES:-104857600}"

case "$HAMPER_BACKUP_DB_URL" in
  *"db.${EXPECTED_PROJECT_REF}.supabase.co"*) ;;
  *) echo "Backup connection is not the approved DEV project. Refusing to export." >&2; exit 1 ;;
esac
[[ "$HAMPER_BACKUP_AGE_RECIPIENT" == age1* ]] || { echo "AGE recipient is invalid." >&2; exit 1; }
[[ "$MAX_DUMP_BYTES" =~ ^[0-9]+$ ]] || { echo "HAMPER_BACKUP_MAX_BYTES must be an integer." >&2; exit 1; }

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT
dump="$tmp_dir/hamper-dev.dump"
encrypted="$tmp_dir/hamper-dev.dump.age"
deletions_dump="$tmp_dir/hamper-customer-deletions.dump"
deletions_encrypted="$tmp_dir/hamper-customer-deletions.dump.age"
manifest="$tmp_dir/manifest.json"

tables=(
  "--table=public.hamper_customers"
  "--table=public.hamper_contexts"
  "--table=public.hamper_gift_sets"
  "--table=public.hamper_product_lines"
  "--table=private.hamper_mutations"
  "--table=private.hamper_audit_log"
)

# Purge only after all data backups that could contain these Customers have
# expired: 37 days = 30-day backup retention plus a 7-day safety margin.
psql -X -v ON_ERROR_STOP=1 --dbname="$HAMPER_BACKUP_DB_URL" \
  -c "delete from private.hamper_customer_deletions where deleted_at < now() - interval '37 days'" >/dev/null

pg_dump --dbname="$HAMPER_BACKUP_DB_URL" --data-only --format=custom --compress=9 \
  --no-owner --no-acl "${tables[@]}" --file="$dump"
pg_dump --dbname="$HAMPER_BACKUP_DB_URL" --data-only --format=custom --compress=9 \
  --no-owner --no-acl --table=private.hamper_customer_deletions --file="$deletions_dump"

dump_size="$(stat -c '%s' "$dump")"
if (( dump_size > MAX_DUMP_BYTES )); then
  echo "Hamper data dump exceeds the 100 MiB guard. No upload was made." >&2
  exit 1
fi
deletions_size="$(stat -c '%s' "$deletions_dump")"

age -r "$HAMPER_BACKUP_AGE_RECIPIENT" -o "$encrypted" "$dump"
age -r "$HAMPER_BACKUP_AGE_RECIPIENT" -o "$deletions_encrypted" "$deletions_dump"

dump_sha256="$(sha256sum "$dump" | awk '{print $1}')"
encrypted_sha256="$(sha256sum "$encrypted" | awk '{print $1}')"
deletions_sha256="$(sha256sum "$deletions_dump" | awk '{print $1}')"
deletions_encrypted_sha256="$(sha256sum "$deletions_encrypted" | awk '{print $1}')"
encrypted_size="$(stat -c '%s' "$encrypted")"
deletions_encrypted_size="$(stat -c '%s' "$deletions_encrypted")"
created_at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
backup_id="$(date -u +%Y%m%dT%H%M%SZ)"
prefix="hamper-dev/$(date -u +%Y/%m/%d)"
object_key="${prefix}/hamper-dev-${backup_id}.dump.age"
deletions_key="${prefix}/hamper-dev-${backup_id}.customer-deletions.dump.age"
manifest_key="${prefix}/hamper-dev-${backup_id}.manifest.json"

cat > "$manifest" <<JSON
{
  "backupId": "${backup_id}",
  "createdAt": "${created_at}",
  "projectRef": "${EXPECTED_PROJECT_REF}",
  "schemaScope": "hamper-r6-data",
  "format": "pg_dump-custom-data-only",
  "encryption": "age",
  "dumpBytes": ${dump_size},
  "encryptedBytes": ${encrypted_size},
  "dumpSha256": "${dump_sha256}",
  "encryptedSha256": "${encrypted_sha256}",
  "deletionLedgerBytes": ${deletions_size},
  "deletionLedgerEncryptedBytes": ${deletions_encrypted_size},
  "deletionLedgerSha256": "${deletions_sha256}",
  "deletionLedgerEncryptedSha256": "${deletions_encrypted_sha256}",
  "deletionLedgerRetentionDays": 37,
  "tables": [
    "public.hamper_customers",
    "public.hamper_contexts",
    "public.hamper_gift_sets",
    "public.hamper_product_lines",
    "private.hamper_mutations",
    "private.hamper_audit_log"
  ],
  "retentionDays": 30
}
JSON

export AWS_ACCESS_KEY_ID="$HAMPER_R2_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$HAMPER_R2_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION=auto
export AWS_EC2_METADATA_DISABLED=true

aws s3 cp "$encrypted" "s3://${R2_BUCKET}/${object_key}" --endpoint-url "$R2_ENDPOINT" --only-show-errors
aws s3 cp "$deletions_encrypted" "s3://${R2_BUCKET}/${deletions_key}" --endpoint-url "$R2_ENDPOINT" --only-show-errors
aws s3 cp "$manifest" "s3://${R2_BUCKET}/${manifest_key}" --endpoint-url "$R2_ENDPOINT" --only-show-errors

remote_size="$(aws s3api head-object --bucket "$R2_BUCKET" --key "$object_key" --endpoint-url "$R2_ENDPOINT" --query ContentLength --output text)"
remote_ledger_size="$(aws s3api head-object --bucket "$R2_BUCKET" --key "$deletions_key" --endpoint-url "$R2_ENDPOINT" --query ContentLength --output text)"
[[ "$remote_size" == "$encrypted_size" ]] || { echo "R2 business backup size verification failed." >&2; exit 1; }
[[ "$remote_ledger_size" == "$deletions_encrypted_size" ]] || { echo "R2 deletion-ledger size verification failed." >&2; exit 1; }

printf 'Encrypted Hamper DEV backup verified in R2. Data: %s. Deletion ledger: %s. Retention: 30 days.\n' "$object_key" "$deletions_key"
