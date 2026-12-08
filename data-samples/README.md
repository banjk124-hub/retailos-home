# RetailOS Data Samples

This directory is the version-controlled reference area for inspecting real data shapes and testing data contracts. It is not a production data store and must not become a dump of operational exports.

## Goals

- Preserve representative source samples so contributors and AI-assisted reviews can inspect actual field names, types, nullability, keys, and relationships.
- Keep source evidence distinct from canonical schemas and derived projections.
- Make sample provenance explicit and reproducible.
- Support selective DEV-to-PROD promotion without copying development-only or sensitive material by accident.

## Safety rules

1. Never commit credentials, access tokens, cookies, employee/customer personal data, or confidential business information.
2. Treat every real export as restricted until reviewed and sanitized. Prefer synthetic samples that preserve structure and edge cases.
3. Do not add full operational snapshots. Keep samples small and representative; large fixtures require an explicit review and a documented reason.
4. Do not silently rename source columns in source samples. Preserve original headers and document any normalization separately.
5. Every sample must declare whether it is `synthetic`, `sanitized_real`, or `schema_only`, plus its source, extraction date, sanitization notes, and limitations.
6. A sample is evidence, not the schema authority. Canonical contracts live under `schemas/` and must be supported by profiling and consumer analysis.
7. Do not duplicate the same fixture in multiple folders. Reference its dataset ID and path instead.

## Suggested layout

```text
data-samples/
  README.md
  _templates/
    dataset-profile.template.yaml
    sample-manifest.template.yaml
  sources/
    inventory/
    sales/
    pricing/
    mapping/
  snapshots/
  transactions/
  schemas/
  manifests/
```

Create a folder only when a real, reviewed dataset or contract is added. Do not create empty folders just to reserve speculative domains.

## Dataset intake checklist

For each dataset, record:

- Stable dataset ID and human-readable name.
- Source system and source owner.
- Business meaning and grain (what one record represents).
- Original fields, types, examples, nullability, and known anomalies.
- Candidate primary/natural keys and uniqueness scope.
- Relationships to other datasets.
- Update pattern: full snapshot, incremental changes, event/transaction, or reference data.
- Consumers in RetailOS and the fields they actually use.
- Sensitivity classification, retention, and permitted environments.
- Sample provenance and sanitization method.

## Naming and identity

Use stable lowercase dataset IDs such as `inventory_snapshot`, `sales_daily`, and `product_barcode`. These are examples only, not a declaration that those datasets have been approved.

Do not infer a universal product key or row grain from a column name. Validate uniqueness and relationships against representative source data first.

## Promotion

DEV is the authoring and validation environment. Promotion to PROD must be explicit and selective:

- Promote approved schemas, contracts, documentation, validators, and safe synthetic fixtures.
- Promote sanitized real samples only when there is a documented operational need and approval.
- Exclude raw exports, local-only test data, secrets, credentials, environment files, and temporary profiling output by default.
- Use the promotion manifest and record the source commit and release identifier.
- A PROD release must not require DEV runtime URLs, credentials, or infrastructure identifiers.

See [the data architecture and promotion contract](../docs/data-architecture/README.md).
