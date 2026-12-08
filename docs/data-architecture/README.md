# RetailOS Data Architecture

## Status

Initial repository contract. Dataset definitions and storage decisions remain unapproved until source data, ETL transformations, and RetailOS consumers have been inspected.

## Architecture decision sequence

Do not provision storage or create per-module datasets from assumptions. Follow this sequence:

1. Inventory source systems, files, sheets, APIs, and current ETL outputs.
2. Profile representative samples without changing source semantics.
3. Establish record grain, identity, keys, field meaning, temporal behavior, and ownership.
4. Map consumers and identify duplicated fields, duplicated records, and derived views.
5. Define canonical contracts only where shared semantics are demonstrated.
6. Decide which artifacts are snapshots, reference/master data, projections, transactions, or collaboration state.
7. Assign storage and delivery policies to each approved dataset.
8. Validate compatibility and promotion before production rollout.

## Platform boundaries

- Cloudflare is the general data ingress, registry, storage, versioning, policy, and distribution platform. It must accept authorized producers independently of any single source such as Apps Script.
- RetailOS runtime consumes datasets through stable contracts and maintains device-local working/cache state according to dataset policy.
- Supabase is reserved for approved collaborative transactions and realtime state that require shared writes, subscriptions, or server-side coordination.
- These are target responsibilities, not proof that every component has already been implemented.

## Data categories

Classify each dataset by behavior rather than by module name:

- Source evidence: source-shaped data retained for traceability.
- Reference/master data: stable identities and shared descriptive attributes.
- Snapshot: point-in-time state with explicit as-of time and version.
- Event/transaction: business actions and append/change records.
- Projection: derived read model built from one or more authoritative inputs.
- Runtime/local state: device-specific cache, drafts, and pending work.
- Configuration: rules and mappings with ownership and versioning.

A dataset may have more than one representation, but each representation must have a declared purpose and lineage. Do not copy data merely to make a module-specific folder or table.

## Dataset contract minimum

An approved dataset contract must define:

- dataset ID and semantic description;
- owner/source authority;
- grain and identity scope;
- field names, types, nullability, units, and enumerations;
- primary and foreign keys, including uniqueness evidence;
- temporal semantics (event time, effective time, snapshot time);
- update and deletion behavior;
- schema compatibility policy;
- sensitivity and access policy;
- consumers and required fields;
- retention and storage policy;
- sample and validation fixtures;
- lineage to source and transformation.

## DEV to PROD promotion

DEV repository: `banjk124-hub/retailos-home`.

PROD repository: `gohongngu1508/retailos-home`.

Promotion is release-based and allowlisted, not an unconditional repository mirror:

1. Approve the artifact in DEV.
2. Add its exact path and version to the release promotion manifest.
3. Run schema/sample validation and relevant application checks.
4. Record source commit, release tag, target environment, and exclusions.
5. Apply only approved paths to PROD.
6. Keep environment-specific configuration and secrets outside promoted artifacts.

Default eligible artifacts: approved schemas, data contracts, documentation, validators, migration definitions, and synthetic fixtures. Sanitized real samples require explicit approval. Raw operational data and secrets are excluded by default.

## Current non-goals

- No Cloudflare bucket/KV/DO provisioning is implied by this document.
- No Supabase tables are implied by this document.
- No canonical Product/Inventory/Sales schema is approved yet.
- No source sample is fabricated and presented as real evidence.
- No existing RetailOS data flow is changed by adding this documentation.

## Next audit inputs

Add representative, sanitized source samples and link them to their current ETL steps and consumers. Begin with the actual TỒN TỔNG, BÁN RA, and MAPPING QUẦY structures, then inspect existing RetailOS data contracts and cache implementations before proposing canonical datasets.
