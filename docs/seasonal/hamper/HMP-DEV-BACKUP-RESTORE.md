# Hamper DEV backup and restore

## Design

- Supabase Postgres is the one authoritative Hamper data owner.
- GitHub Actions runs one scheduled logical data export at 03:00 Asia/Ho_Chi_Minh.
- Only the six Hamper business/ledger tables are exported: Customer, Context, Gift Set, Product Line, idempotency and PII-free audit.
- The custom-format PostgreSQL dump is compressed, encrypted with age **before upload**, and stored in the dedicated Cloudflare R2 bucket `retailos-hamper-dev-backups`.
- R2 lifecycle expires the `hamper-dev/` prefix after 30 days. The bucket is separate from the existing RetailOS snapshot bucket.
- The workflow has a 100 MiB per-dump guard. The 30-day R2 retention plus this guard caps the backup footprint at about 3 GiB worst case, leaving headroom under the R2 Free 10 GB-month allowance.
- Restore is manual and destructive, requires the local age private identity, validates the direct DEV database host and requires a typed confirmation. It replaces six tables inside one database transaction and suppresses Realtime triggers during restoration. App clients catch up through the existing foreground/reconnect Picked List snapshot refresh.

No Customer PII or database dump is placed in GitHub Actions Artifacts. CI artifacts are temporary evidence only (7 days geometry, 2 days failure evidence).

## One-time GitHub repository setup

Create an R2 S3 API token scoped to the single bucket `retailos-hamper-dev-backups` with Object Read & Write. Do not use an account-wide token.

Configure these DEV repository settings:

- Actions secret `HAMPER_BACKUP_DB_URL`: Supabase DEV direct PostgreSQL URL for project ref `vaqljqzriyhcdudpfupk`.
- Actions secret `HAMPER_R2_ACCESS_KEY_ID`: R2 token Access Key ID.
- Actions secret `HAMPER_R2_SECRET_ACCESS_KEY`: R2 token Secret Access Key.
- Actions variable `HAMPER_BACKUP_AGE_RECIPIENT`: public recipient from the administrator's age key pair (starts with `age1`).

Keep the private age identity outside GitHub, outside the PWA, and outside the R2 bucket. Store it offline with the DEV recovery owner. The repository cannot retrieve or reconstruct this private key.

Until those four values are supplied, the scheduled workflow deliberately skips without connecting to Postgres or R2. The bucket and 30-day lifecycle rule are already provisioned.

## Restore procedure

1. Download the encrypted `.dump.age` object from `hamper-dev/YYYY/MM/DD/` in the R2 bucket.
2. Set `HAMPER_RESTORE_DB_URL` to the DEV direct PostgreSQL URL, `HAMPER_RESTORE_AGE_IDENTITY_FILE` to the offline private identity file, and `HAMPER_RESTORE_BACKUP_FILE` to the downloaded object.
3. Set the private identity file permissions to `600`.
4. Run `bash scripts/restore-hamper-dev.sh` from an administrator workstation with PostgreSQL 17 client tools and age installed.
5. Verify the returned row counts and have active devices foreground/reconnect so the authoritative Picked List snapshot is reloaded.

Never run this script against Production. It refuses any database URL that does not contain the approved DEV project reference and requires a typed destructive confirmation.
