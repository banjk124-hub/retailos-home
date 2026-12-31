#!/usr/bin/env bash
set -euo pipefail
: "${PGHOST:?PGHOST is required}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
: "${PGPASSWORD:?PGPASSWORD is required}"
PGDATABASE="${PGDATABASE:-postgres}"
export PGPORT PGUSER PGDATABASE

psql -v ON_ERROR_STOP=1 -f tests/postgres/hamper-r4-transaction-proof.sql
psql -v ON_ERROR_STOP=1 -f tests/postgres/hamper-r4-realtime-policy-proof.sql

run_mutation() {
  local key="$1" context="$2" hash="$3" delay="$4"
  psql -X -v ON_ERROR_STOP=1 -Atc "SET search_path=hamper_r4_test,public; SELECT apply_context_mutation('10000000-0000-0000-0000-000000000001','${key}','create','${context}',0,'${hash}',NULL,${delay});"
}

run_mutation same-key '00000000-0000-0000-0000-000000000003' same-hash 350 > /tmp/r4-same-a.log 2>&1 &
a=$!
run_mutation same-key '00000000-0000-0000-0000-000000000003' same-hash 350 > /tmp/r4-same-b.log 2>&1 &
b=$!
wait "$a"
wait "$b"
cat /tmp/r4-same-a.log /tmp/r4-same-b.log
grep -q 'committed:' /tmp/r4-same-a.log /tmp/r4-same-b.log
grep -q 'replayed:' /tmp/r4-same-a.log /tmp/r4-same-b.log
psql -v ON_ERROR_STOP=1 -Atc "SET search_path=hamper_r4_test,public; SELECT assert_true((SELECT revision=1 FROM contexts WHERE id='00000000-0000-0000-0000-000000000003'),'same-key race has one revision'); SELECT assert_true((SELECT count(*)=1 FROM gift_sets WHERE context_id='00000000-0000-0000-0000-000000000003'),'same-key race has one child');"

run_mutation race-a '00000000-0000-0000-0000-000000000004' hash-a 350 > /tmp/r4-race-a.log 2>&1 &
a=$!
run_mutation race-b '00000000-0000-0000-0000-000000000004' hash-b 350 > /tmp/r4-race-b.log 2>&1 &
b=$!
set +e
wait "$a"; sa=$?
wait "$b"; sb=$?
set -e
cat /tmp/r4-race-a.log /tmp/r4-race-b.log
if [[ $(( (sa == 0) + (sb == 0) )) -ne 1 ]]; then
  echo "Expected exactly one CAS winner; statuses were $sa and $sb" >&2
  exit 1
fi
grep -q 'STALE_OR_DELETED_CONTEXT' /tmp/r4-race-a.log /tmp/r4-race-b.log
psql -v ON_ERROR_STOP=1 -Atc "SET search_path=hamper_r4_test,public; SELECT assert_true((SELECT revision=1 FROM contexts WHERE id='00000000-0000-0000-0000-000000000004'),'revision race has one winner'); SELECT assert_true((SELECT count(*)=1 FROM gift_sets WHERE context_id='00000000-0000-0000-0000-000000000004'),'loser has no child writes');"
echo "R4 PostgreSQL transaction proof passed (isolated test database only)."

bash tests/postgres/run-hamper-r4-backup-restore-proof.sh
