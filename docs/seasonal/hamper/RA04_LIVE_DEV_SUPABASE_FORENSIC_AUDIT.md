# RA-04 — Live DEV Supabase Forensic Audit

**Status:** Read-only database and repository audit completed for the inspected Hamper persistence boundary.  
**Date:** 2026-12-17  
**Repository:** `banjk124-hub/retailos-home`, PR #370 branch `docs/hamper-ra01-ra02-audit`  
**Supabase target:** DEV PROTOTYPE, project ref `vaqljqzriyhcdudpfupk`, PostgreSQL `17.11.0.003`, region `ap-northeast-1`, status `ACTIVE_HEALTHY`.  
**Explicit exclusions:** Production project, database writes, migrations, data edits, grants/policy changes, Edge Function deployment and branch creation were not performed.

---

## 1. Executive conclusion

The live DEV database contains the nested committed Hamper schema and RPC boundary described by RD-04. The important relational shape is present:

`tet_hampers → tet_hamper_gift_sets → tet_hamper_product_lines`

The legacy flat `tet_hamper_items` table and legacy mutation ledger remain present as compatibility structures. The nested Collection mutation ledger exists but currently has **zero rows**. The inspected DEV data contains one archived Display Collection at schema version 1 / revision 3, one Gift Set, three nested Product Lines and three legacy flat items. This is not evidence that the new nested commit RPC has been exercised by a committed live record.

The live security boundary is materially aligned with RD-04:
- exposed parent/child tables have RLS enabled;
- authenticated users have SELECT, not direct INSERT/UPDATE/DELETE, on the inspected committed tables;
- anonymous has no table access;
- mutation ledgers in `private` have no authenticated table access;
- public RPC wrappers are SECURITY INVOKER and executable by authenticated, not anon/PUBLIC;
- private mutation implementations are SECURITY DEFINER with an empty `search_path` and operational-session checks;
- private Broadcast topics are protected by authenticated SELECT policies tied to the operational employee predicate.

The most important forensic finding is **migration-history/source drift**. The live migration ledger ends at version `20261215170119` with migration name `tet_hamper_legacy_broadcast_invalidation_only`, while the repository contains a same-purpose migration file at version `20261215164720`. In addition, RD-04's checkpoint table mislabels the `20261215164720` migration as `tet_hamper_legacy_rpc_nested_projection`; repository search locates that distinct migration at `20261215164314`. These are not safe to dismiss as cosmetic: migration identity is the deployment/reconciliation contract. Do not rewrite migration history or apply a replacement until the exact live SQL and repository provenance are reconciled.

**RA-04 recommendation:** Do not begin schema changes for RA-03. Keep the current DEV database untouched. First close the migration-ledger/source discrepancy and prove the active client compatibility boundary. The live schema is sufficiently present for the next *planning* stage, but the migration chain is not yet accepted as reproducible from the repository.

---

## 2. Evidence and method

Read-only sources inspected:
1. Supabase DEV project metadata and live migration ledger.
2. Live table/column/primary-key/foreign-key metadata for `public` and `private`.
3. PostgreSQL catalogs for constraints, indexes, functions, function ACLs, function security mode, trigger definitions, RLS policies and Realtime message policies.
4. Explicit privilege checks using `has_table_privilege` and `has_function_privilege`.
5. Current repository files for RD-04, repository RPC adapters, Broadcast subscriptions, Collection reconciliation and commit coordinator.
6. Supabase project issue/linter output.

No SQL mutation was executed. The read queries were catalog/metadata reads and aggregate counts only; no customer names, phone numbers or record payloads were selected.

---

## 3. Live migration ledger versus repository

### 3.1 Live DEV ledger

The live ledger reports the following Hamper migration sequence:

| Version | Live migration name |
|---|---|
| `20261212060343` | `tet_hamper_shared_workflow` |
| `20261212060412` | `tet_hamper_mutation_function_boundary` |
| `20261212060813` | `tet_hamper_remove_redundant_item_index` |
| `20261212061428` | `tet_hamper_revision_guard` |
| `20261212095053` | `tet_hamper_broadcast_summary` |
| `20261212095134` | `tet_hamper_read_api` |
| `20261212100916` | `tet_hamper_mutation_ledger_rls` |
| `20261212121643` | `tet_hamper_full_snapshot_sync` |
| `20261212121728` | `tet_hamper_remove_legacy_read_rpcs` |
| `20261212122222` | `tet_hamper_archive_mutation` |
| `20261212123921` | `tet_hamper_archive_security_boundary` |
| `20261213100000` | `tet_hamper_allow_duplicate_goldcode_rows` |
| `20261215163200` | `tet_hamper_nested_collection_persistence` |
| `20261215163236` | `tet_hamper_nested_legacy_compatibility_and_invalidation` |
| `20261215163253` | `tet_hamper_customer_collection_constraint_hardening` |
| `20261215163323` | `tet_hamper_collection_mutation_actor_index` |
| `20261215163415` | `tet_hamper_collection_read_legacy_projection_compatibility` |
| `20261215164314` | `tet_hamper_legacy_rpc_nested_projection` |
| `20261215170119` | `tet_hamper_legacy_broadcast_invalidation_only` |

### 3.2 Repository/document discrepancy

The repository search found:
- `supabase/migrations/20261215164314_tet_hamper_legacy_rpc_nested_projection.sql` — the legacy RPC nested projection/authorization path.
- `supabase/migrations/20261215164720_tet_hamper_legacy_broadcast_invalidation_only.sql` — the broadcast invalidation-only trigger definition.

RD-04 checkpoint table currently assigns the name `tet_hamper_legacy_rpc_nested_projection` to version `20261215164720`, which conflicts with the actual repository filename and the live ledger's `20261215164314` entry.

The live database records the invalidation-only migration at `20261215170119`, not `20261215164720`. The matching same-purpose repository file currently surfaced by GitHub search is stamped `20261215164720`. This audit did not find a corresponding repository file stamped `20261215170119` at the inspected PR head. Therefore the exact deployed SQL provenance and migration-file identity remain **unresolved**.

Required closure:
1. Retrieve the exact SQL that was applied as live version `20261215170119` from the authoritative deployment/operator record.
2. Compare it byte-for-byte or normalized-SQL against the repository file stamped `20261215164720`.
3. Determine whether `20261215170119` is an intentional reapplication, a renamed copy, or a separately modified migration. Do not infer which.
4. Reconcile the migration manifest and RD-04 checkpoint table without editing the live ledger.
5. Add a CI guard that checks migration filenames/versions and documentation references against the agreed source of truth.

Do not rename an already-applied migration file, insert a fabricated historical migration, reset the project, or use `repair`/rebase to make the ledger appear clean. Any future correction must preserve the live migration history and be reviewed as a forward-only source-of-truth repair.

---

## 4. Live relational schema

### 4.1 Tables and keys

| Table | Live purpose | Primary key | RLS |
|---|---|---|---|
| `public.tet_hampers` | Collection parent, type, customer planning, status/revision/schema version | `id` | Enabled |
| `public.tet_hamper_gift_sets` | Gift Set children, `set_quantity`, ordering | `id` | Enabled |
| `public.tet_hamper_product_lines` | Product Lines, catalog identity provenance, `quantity_per_set`, price snapshot | `id` | Enabled |
| `public.tet_hamper_items` | Legacy flat compatibility projection | `id` | Enabled |
| `private.tet_hamper_collection_mutations` | Nested Collection request ledger | `request_id` | Enabled |
| `private.tet_hamper_mutations` | Legacy mutation request ledger | `request_id` | Enabled |

Important live columns:
- Parent: `collection_type`, `customer_name`, `customer_phone`, `planned_set_count`, `budget_per_set`, `schema_version`, `revision`, `status`.
- Gift Set: `hamper_id`, `set_quantity`, `sort_order`.
- Product Line: `gift_set_id`, `catalog_row_id`, `catalog_identity_mode`, `goldcode`, `barcode`, `quantity_per_set`, applied/regular price and snapshot provenance.
- Collection ledger: `request_id`, `actor_user_id`, `collection_id`, `payload_fingerprint`, `revision`, `result`.

Foreign keys connect parent to Gift Sets, Gift Sets to Product Lines, and mutation ledgers to parent/actor. Child foreign keys use cascading delete. The inspected Product Line identity is UUID; no GOLDCODE/BARCODE uniqueness constraint was found. This preserves the domain rule that repeated catalog codes do not collapse distinct source rows.

### 4.2 Live constraints and indexes

Live constraints enforce:
- Collection type is `display` or `customer`;
- Display Collections have no customer fields;
- Customer Collections require name, phone, positive planned count and non-negative per-set budget;
- valid Collection status and schema version;
- positive revisions and bounded names;
- positive Gift Set quantity and non-negative sort order;
- Product Line quantity in the 1–999 range, positive applied price, valid catalog identity mode and bounded source fields;
- regular price, when present, exceeds applied price;
- SHA-256-shaped payload fingerprint and object-shaped mutation result.

Indexes include parent status/update ordering, Gift Set parent/order, Product Line Gift Set/order, primary keys and mutation-ledger actor/parent lookups. No uniqueness on GOLDCODE or BARCODE was found for nested Product Lines.

---

## 5. Live data state

Metadata/count-only inspection returned:

| Entity | Count |
|---|---:|
| Collection parents | 1 |
| Gift Sets | 1 |
| Nested Product Lines | 3 |
| Legacy flat items | 3 |
| Legacy mutation ledger rows | 3 |
| Nested Collection mutation ledger rows | 0 |

The one parent is `archived`, `schema_version = 1`, `revision = 3`, type `display`. No customer PII was selected.

Interpretation:
- The live database has the nested tables and RPC code installed.
- The existing record remains a legacy-version parent and is archived.
- No committed record currently demonstrates a successful nested Collection RPC in the live ledger.
- The zero-row nested ledger is not a defect by itself; it means live usage of the new mutation boundary is not evidenced by current records.
- Do not create a test Collection in the live database as part of this read-only audit.

---

## 6. RPC and security boundary

### 6.1 Live RPC surface

| Public RPC | Live signature | SECURITY mode | Authenticated EXECUTE | Anon/PUBLIC EXECUTE |
|---|---|---|---|---|
| `commit_tet_hamper_collection` | `(uuid,bigint,uuid,jsonb)` | INVOKER | Yes | No |
| `get_tet_hamper_collection` | `(uuid)` | INVOKER | Yes | No |
| `get_tet_hamper_collection_sync_snapshot` | `()` | INVOKER | Yes | No |
| `archive_tet_hamper_collection` | `(uuid,bigint,uuid)` | INVOKER | Yes | No |

Private implementations for commit/archive/read are SECURITY DEFINER, set an empty `search_path`, schema-qualify database objects and check both `auth.uid()` and `private.retailos_can_access_operational_data()`. Their ACLs do not grant execution to anon or PUBLIC; authenticated execution is used through the public wrapper.

Legacy `save_tet_hamper` and `archive_tet_hamper` wrappers remain installed for compatibility. Legacy save implementation also has an operational-session guard and fences writes against nested-version records. This compatibility path must not be removed until active/deployed client versions are accounted for.

### 6.2 Table grants and RLS

Explicit privilege checks confirmed:
- `anon`: no SELECT/INSERT/UPDATE/DELETE on `public.tet_hampers`.
- `authenticated`: SELECT on parent, Gift Set and Product Line tables; no direct INSERT/UPDATE/DELETE on inspected tables.
- `authenticated`: no SELECT/UPDATE on either private mutation ledger.
- Public RLS SELECT policies require an authenticated operational employee and active parent Collection; child policies resolve visibility through the active parent.
- Private mutation ledgers have RLS enabled and no client policies. This is intentional defense-in-depth when the private schema is not exposed; the absence of policies is not by itself a client bypass because authenticated has no table privileges.

Supabase linter reports informational `rls_enabled_no_policy` for the two private ledgers and `public.account_directory_revision`. These should remain documented as intentional only while schema exposure and grants continue to prove no client access. The public singleton table finding deserves a separate review because it is in an exposed schema.

### 6.3 Function security review

The live RPC wrappers use `SECURITY INVOKER`, fixed empty search paths and explicit grants. Private privileged functions use `SECURITY DEFINER`, fixed empty search paths and in-body employee authorization. This matches the intended controlled-write architecture; do not replace with direct client DML or broaden grants to resolve client errors.

---

## 7. Trigger and Realtime verification

Live trigger:
- `public.tet_hampers_broadcast_after_commit` is an AFTER INSERT OR UPDATE constraint trigger, DEFERRABLE INITIALLY DEFERRED.
- It calls `private.broadcast_tet_hamper_change()`.
- The live trigger function emits `collection.changed` on private topic `tet-hamper-collections` with Collection ID, revision, action and updated timestamp only.
- For legacy `schema_version < 2`, it also emits `hamper.changed` on `tet-hampers` as an invalidation hint with `hamper: null` and `requiresSnapshot: true`; it does not broadcast a child snapshot.
- The live `realtime.messages` policies require `extension = 'broadcast'`, exact topic match and operational employee access for authenticated role.

The Hamper tables are **not listed in the Postgres Changes publication**. This is consistent with the current application using private Broadcast/Replay rather than subscribing to row-level Postgres Changes. Do not add tables to `supabase_realtime` publication unless the architecture is intentionally changed.

The client source:
- subscribes to private topics `tet-hamper-collections` / `collection.changed` and legacy `tet-hampers` / `hamper.changed`;
- treats events as hints;
- fetches the authoritative Collection or full active snapshot;
- revision-checks cache writes and preserves LKG on reconciliation failure.

This is aligned with PCR-01: Realtime is invalidation/notification, not committed-data authority and never a Working Session transport.

---

## 8. Client integration and compatibility

Repository code currently exposes both contracts:
- nested: `commit_tet_hamper_collection`, `get_tet_hamper_collection`, `get_tet_hamper_collection_sync_snapshot`, `archive_tet_hamper_collection`;
- legacy flat: `save_tet_hamper`, `get_tet_hamper_sync_snapshot`, `archive_tet_hamper`.

The nested commit coordinator still consumes owner + `draftId` APIs, persists a commit intent in the local aggregate, fingerprints payload, invokes the nested RPC, fetches authoritative data, updates committed cache, resolves intent and only then attempts local record deletion. This is a useful technical path but its current domain adapter is still Draft-named and is not yet the active employee journey.

RA-03 therefore remains correct: introduce a Working Session/domain adapter first; do not rename only UI labels or remove physical stores. Existing local IndexedDB v5 records and legacy DB RPC paths must remain compatible until the active route, cache consumers, deployed browser clients and migration tests prove cutover.

---

## 9. Supabase linter findings

Current issue scan returned:
1. **Warning:** Leaked Password Protection disabled.
2. **Info:** RLS enabled with no policy on `private.tet_hamper_collection_mutations`.
3. **Info:** RLS enabled with no policy on `private.tet_hamper_mutations`.
4. **Info:** RLS enabled with no policy on `public.account_directory_revision`.
5. **Info:** unused indexes, including mutation-ledger lookup indexes and several older account/legacy Hamper indexes.

Interpretation:
- The two private-ledger findings are consistent with the intended model only if private schema is not exposed and client roles retain no table privileges; both were confirmed in this audit.
- `public.account_directory_revision` is a separate exposed-schema finding and should be checked for explicit grants/API exposure and intended access in a dedicated security follow-up. No change was made.
- Unused-index findings are not an instruction to drop indexes. The mutation-ledger actor/collection indexes support FK/lookup and integrity paths; workload may not yet exercise them. Do not drop without workload and FK review.
- Leaked-password protection is an Auth project setting, unrelated to Hamper migration. It remains an outstanding project security warning; no setting was changed.

---

## 10. RA-04 findings register

| ID | Finding | Severity | Required disposition |
|---|---|---|---|
| RA04-01 | Live ledger migration `20261215170119` has no matching same-version migration file found at inspected PR head; same-purpose file is stamped `20261215164720`. | **Blocker** | Reconcile exact deployed SQL and repository migration identity before any future DB migration. |
| RA04-02 | RD-04 checkpoint maps `20261215164720` to wrong migration name; distinct legacy RPC projection is `20261215164314`. | High | Correct documentation from ledger + repository evidence; add migration manifest guard. |
| RA04-03 | Nested Collection mutation ledger has zero rows; only legacy parent/data is present and schema_version remains 1. | Evidence gap | Do not claim live nested commit usage; validate with isolated disposable test environment or approved rollback-only test later. |
| RA04-04 | Legacy flat RPC and tables remain installed alongside nested contract. | Compatibility dependency | Preserve until active/deployed clients are inventoried and old path is no longer called. |
| RA04-05 | `public.account_directory_revision` has RLS enabled without policy. | Security review | Verify grants and Data API exposure; no speculative policy. |
| RA04-06 | Supabase Auth leaked-password protection is disabled. | Security warning | Separate Auth owner decision; not part of RA-03 implementation. |
| RA04-07 | Unused-index linter notices include ledgers and legacy structures. | Informational | No index deletion until query workload/FK and compatibility review. |
| RA04-08 | Active Hamper journey does not yet use the nested commit path end-to-end. | Product/implementation gap | RA-03A–E; keep no Draft entity in domain/UI and retain compatibility adapter. |

---

## 11. Recommended implementation sequence after RA-04

### Gate 0 — migration provenance (must close first)
- Retrieve exact live SQL for `20261215170119`.
- Reconcile version/name/content against the repository migration chain.
- Correct RD-04's migration table and add an automated check that all live migration versions are represented by exactly one tracked SQL file.
- No ledger repair, reapply or Production action.

### Gate 1 — security/contract regression
- Add read-only SQL contract assertions for table grants, RLS, function ACL/security mode, empty search path, trigger function body, private topic policy and no Postgres Changes publication dependency.
- Add a specific assertion for `public.account_directory_revision` grants/exposure before deciding whether its no-policy state is acceptable.
- Keep private mutation ledgers inaccessible to client roles.

### Gate 2 — domain and persistence adapter
- Implement RA-03A Working Session vocabulary/commands over existing local v5 storage.
- Preserve owner scope, local revision/CAS, quarantine, migration diagnostics and pending Commit Intent.
- Do not create new Supabase tables for Working Sessions; they remain device-local and unshared.

### Gate 3 — commit protocol hardening
- Freeze immutable payload snapshot, not fingerprint alone.
- Persist/reconstruct Commit Receipt before cleanup.
- Classify only known definitive SQL rejections as safe to release intent; unknown transport/database outcomes keep the same request ID and exact payload.
- Add crash-point tests around RPC, authoritative read, committed-cache commit and local session finalization.

### Gate 4 — active route cutover
- Complete ED preparation/recovery/review/confirmation flows.
- Replace active Draft Library CRUD with contextual continuation and explicit abandon.
- Route commit and committed read through nested Collection APIs.
- Keep legacy compatibility until source and deployed-client evidence permits retirement.

### Gate 5 — later acceptance
- Disposable DEV/test environment for transactional RPC verification.
- Authenticated two-device, reconnect, replay boundary, offline/restart, account-switch and physical iOS/Android acceptance.
- Production remains a separate authorization and migration project.

---

## 12. Acceptance status

- [x] Correct DEV project identified and healthy.
- [x] Live migration ledger captured.
- [x] Parent/child schema, columns, keys, constraints and indexes inspected.
- [x] Live RLS policies and table grants inspected.
- [x] Public/private RPC signatures, security modes, ACLs and search paths inspected.
- [x] Trigger and private Broadcast authorization inspected.
- [x] Realtime publication dependency checked.
- [x] Client RPC/reconciliation/commit coordinator source traced.
- [x] Supabase linter findings captured.
- [x] No database or Production mutation performed.
- [ ] Live migration SQL provenance reconciled — **blocker**.
- [ ] `public.account_directory_revision` exposure/grant decision closed.
- [ ] Disposable authenticated nested RPC contract test repeated against the exact current schema.
- [ ] Two-device/physical-device acceptance — later gate, not RA-04.

**RA-04 conclusion:** Live DEV schema/security architecture is substantially present and aligned with PCR-01. The migration source-of-truth discrepancy is a hard stop for further schema migration, not a reason to modify the live database. RA-03 can proceed to non-destructive domain/UI implementation planning only after migration provenance is reconciled and the remaining security contract is explicitly recorded.
