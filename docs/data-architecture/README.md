# RetailOS Data Architecture

## Status

Initial architecture and evidence contract. Actual dataset definitions, transformation rules, and storage decisions remain unapproved until representative RAW inputs, intermediate processing outputs, final app payloads, and RetailOS consumers have been inspected.

## Core principle

Do not design the storage model from module names or assumptions. First reconstruct the real data lineage from source to app consumption. A single business dataset may pass through several processing runtimes, and the same logical information must not be copied into separate stores without a declared purpose.

## End-to-end data lifecycle

```text
External / Internal Producers
        |
        v
RAW SOURCE ARTIFACTS
(original files, sheets, API payloads)
        |
        v
PROCESSING PIPELINE (one or more stages; may branch)
  - Google Apps Script / ETL
  - Local machine / local compute
  - Other approved compute services
        |
        v
INTERMEDIATE STAGE OUTPUTS
(stage-specific evidence, only at meaningful boundaries)
        |
        v
FINAL APP-READY OUTPUT CONTRACTS
(versioned, validated, minimal for consumer needs)
        |
        v
CLOUDFLARE DATA PLATFORM
(authorized ingestion, registry, storage, versioning, delivery)
        |
        v
RETAILOS DATA RUNTIME
(device cache, indexes, local projections, business calculations)
        |
        +----> Local-only workflows
        |
        +----> Supabase when shared transactions / realtime collaboration are required
```

This is a logical model, not a requirement that every dataset must pass through every box. The processing graph may branch, combine sources, or run some transformations locally. The source of each final field must remain traceable.

## Evidence-first design sequence

1. Inventory source systems, original files, sheets, API payloads, and current RAW structures.
2. Capture representative RAW samples without changing source semantics.
3. Reconstruct Apps Script processing stages and local-compute stages from actual scripts/configuration.
4. Capture representative input/output artifacts at meaningful stage boundaries.
5. Profile field changes, record counts, grain, keys, joins, filters, aggregation, null behavior, and data loss.
6. Inspect the final payload actually delivered to or read by RetailOS.
7. Trace app consumers, fields used, local calculations, indexes, and locally written state.
8. Identify duplicated facts, redundant projections, unnecessary columns, and missing fields.
9. Define canonical semantics and app-ready contracts only where evidence supports them.
10. Only then choose storage, cache, delivery, and realtime policies.

## Distinguish the data layers

- **RAW source:** source-shaped evidence. Preserve original field names and parsing-relevant quirks.
- **Intermediate output:** result of a named processing stage. It is diagnostic/reproducibility evidence, not automatically a permanent production dataset.
- **Final app-ready output:** versioned delivery contract containing the fields and grain required by one or more consumers.
- **Canonical definition:** shared meaning, identity, and relationship rules. It is a logical contract, not necessarily another physical copy.
- **Runtime/local projection:** device-optimized indexes, joins, or derived views. Create locally when they are cheap and consumer-specific; share centrally only when there is a demonstrated need.
- **Transaction/collaboration state:** changes created by users or devices, kept distinct from source snapshots and their immutable versions.

These layers must not be confused with physical storage tiers. A logical layer does not automatically require a separate bucket, table, or copy.

## Processing-stage contract

Every meaningful stage should document:

- stable pipeline ID, stage ID, order, and dependencies;
- execution runtime/location (Apps Script, local compute, Cloudflare, other);
- code/script version and relevant configuration version;
- input artifact IDs, schema versions, and content hashes;
- transformation operations and business purpose;
- source-to-output field mapping;
- filters, joins, join cardinality, deduplication, aggregation grain, calculations, units, timezone, and null/default behavior;
- fields removed and the reason for removal;
- output artifact IDs, schema versions, hashes, and record counts;
- validation results, warnings, errors, and replay instructions.

Capture stage boundaries that explain a transformation. Do not preserve every temporary variable or every full intermediate dataset if a compact profile, diff, or representative fixture is sufficient.

## Final app-ready contract

Each app-ready output must specify:

- dataset ID and semantic purpose;
- consumers and fields actually required by each consumer;
- record grain and stable key;
- schema version, compatibility policy, and dataset version;
- snapshot/effective/observed timestamps and timezone;
- full vs incremental delivery semantics, deletion/tombstone behavior, and ordering;
- partitioning, compression, payload size, and pagination/chunking where needed;
- provenance back to source artifacts and processing stages;
- validation rules and representative fixture.

An app-ready output is optimized for delivery and consumption. It is not automatically the enterprise canonical model, and should not blindly include every source column.

## Platform boundaries

- **Cloudflare:** universal authorized data ingress, producer identity/access policy, dataset registry, version/manifest management, storage, and distribution. It must accept approved producers independently of any single source such as Apps Script. It receives the agreed app-ready contract by default; intermediate artifacts are uploaded only when explicitly needed for audit, replay, or downstream processing.
- **Apps Script and local compute:** interchangeable processing locations where appropriate. Processing placement is decided by source access, runtime limits, data volume, reliability, and operational constraints—not by a blanket rule that all work belongs in Apps Script or Cloudflare.
- **RetailOS runtime:** consumes stable contracts, keeps device-local cache/indexes, performs suitable local calculations, and records local drafts/pending transactions according to business policy.
- **Supabase:** only for approved collaborative transactions and realtime state requiring shared writes, subscriptions, or server-side coordination. Do not mirror static snapshots into Supabase merely to make them usable by the app.

These are target responsibilities, not proof that every component has already been implemented.

## Duplication control

- One authoritative owner per fact or field meaning; multiple consumers may reference it.
- Do not create one physical dataset per module when they need the same underlying facts.
- A projection is justified by a distinct query/performance/contract need and must declare its source lineage.
- Compare semantic content, not only filenames, before storing another sample or output.
- Keep immutable source evidence separate from mutable transactions.
- Reuse stable identifiers and explicit relationships; do not duplicate descriptive master data in every transaction unless a historical snapshot is required by the business.
- Record why a field is retained, derived, transformed, or removed.

## DEV to PROD promotion

DEV repository: `banjk124-hub/retailos-home`.

PROD repository: `gohongngu1508/retailos-home`.

Promotion is release-based and allowlisted, not an unconditional repository mirror:

1. Approve the artifact and its lineage in DEV.
2. Add exact paths and versions to the release promotion manifest.
3. Run schema, fixture, transformation, compatibility, and relevant application checks.
4. Record source commit, release tag, target environment, and exclusions.
5. Apply only approved paths to PROD.
6. Keep environment-specific configuration and secrets outside promoted artifacts.

Default eligible artifacts: approved schemas, app-ready contracts, transformation specifications, documentation, validators, migration definitions, and synthetic fixtures. Sanitized real samples require explicit approval. Raw operational data and secrets are excluded by default.

## Current non-goals

- No Cloudflare bucket/KV/DO provisioning is implied by this document.
- No Supabase tables are implied by this document.
- No canonical Product/Inventory/Sales schema is approved yet.
- No source sample or processing output is fabricated and presented as real evidence.
- No existing RetailOS data flow is changed by adding this documentation.

## First audit scope

Start with actual TỒN TỔNG, BÁN RA, and MAPPING QUẦY RAW samples. Trace each through the real Apps Script Dispatcher stages and any local-compute processing, then capture the final payload currently consumed by RetailOS. Compare that evidence with the app's actual readers/cache implementation before proposing any canonical dataset or infrastructure layout.
