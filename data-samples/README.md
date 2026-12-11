# RetailOS Data Samples

This directory is a version-controlled, inspectable evidence set for the complete data lifecycle: original RAW inputs, intermediate outputs from every processing stage, final app-ready outputs, and (where useful) examples of how RetailOS consumes them.

It is not a production data store and must not become a dump of operational exports.

## Primary purpose

The samples must let reviewers trace one representative input through the actual pipeline and answer:

- What did the source provide, exactly, including original headers, types, formats, blank values, and anomalies?
- Which processing stages ran, where did they run, and what did each stage receive and produce?
- Which fields were renamed, normalized, joined, filtered, calculated, aggregated, split, or discarded?
- Why was each transformation applied, and which rule/version performed it?
- What is the final output contract delivered to RetailOS?
- Which fields does the app actually consume, and which output fields are unnecessary?
- Can the same result be reproduced from the same inputs and processing versions?

## Required evidence layers

A representative pipeline should be recorded as linked artifacts, not as unrelated copies:

```text
data-samples/
  README.md
  _templates/
  pipelines/
  sources/
    raw/
      <source-domain>/
  stages/
    apps-script/
      <pipeline-id>/<stage-id>/
    local-compute/
      <pipeline-id>/<stage-id>/
  outputs/
    app-ready/
      <dataset-id>/
  app-consumption/
    <module-or-consumer>/
  schemas/
  manifests/
```

Create directories when evidence exists; do not create empty speculative folders. Keep each artifact once and reference it from manifests. If a stage output is byte-for-byte or semantically identical to another artifact, reference the existing artifact instead of copying it.

### 1. RAW source samples

Preserve the original source shape as closely as safely possible: original file type, sheet/table names, headers, source field values, formatting or type quirks that affect parsing, blank/null representation, and representative edge cases.

Never silently clean, rename, coerce, or normalize a RAW sample. Any sanitized or synthetic replacement must be labelled clearly and must not be represented as an untouched original.

### 2. Processing-stage samples

Capture inputs and outputs at meaningful stage boundaries, including stages executed in Google Apps Script and stages executed by a local machine or other compute service.

For each stage, record:
- stage ID and order;
- execution location/runtime and code or script version;
- input artifact references and their hashes;
- transformation intent and rules;
- output artifact references and hashes;
- fields added, changed, mapped, filtered, aggregated, or removed;
- row counts before/after and validation results;
- errors, warnings, assumptions, and known limitations.

Do not capture every transient variable or huge intermediate file by default. Capture meaningful boundaries that explain transformations and allow debugging/reproduction.

### 3. Final app-ready outputs

Store representative final payloads exactly as the consuming app receives them, before any optional device-local projection. Include the output schema, dataset/version metadata, key strategy, timestamp semantics, and size/partition information where relevant.

The final output is not automatically the canonical master model. It is a delivery contract optimized for its actual consumers. Avoid repeating large master attributes in every output if a stable reference is sufficient and practical.

### 4. App-consumption evidence

Document which RetailOS modules consume each output, which fields and keys they read, any local calculations or indexes they build, and any device-local state they write. Distinguish downloaded source payload from local projections and transaction state.

## Safety rules

1. Never commit credentials, access tokens, cookies, employee/customer personal data, or confidential business information.
2. Treat every real export as restricted until reviewed and sanitized. Prefer synthetic samples that preserve structure and edge cases.
3. Do not add full operational snapshots. Keep samples small and representative; large fixtures require explicit review and a documented reason.
4. Preserve original RAW field names and semantics in source evidence. Record normalization separately.
5. Every artifact must declare whether it is `synthetic`, `sanitized_real`, or `schema_only`, plus provenance, extraction date, sanitization notes, and limitations.
6. A sample is evidence, not the schema authority. Approved contracts must be derived from profiling, transformations, and consumer analysis.
7. Do not duplicate the same fixture across layers. Link artifacts using stable IDs and manifests.
8. Do not commit local machine paths, hostnames, usernames, secrets, or internal network details. Replace them with safe logical identifiers.
9. Keep production-sized datasets and unrestricted raw business exports out of Git.

## Processing and lineage rules

- Model a pipeline as an ordered directed graph of stages; do not assume it is one linear script.
- A stage may run in Apps Script, local compute, Cloudflare, or another approved runtime.
- Record the exact inputs and outputs for each meaningful stage.
- Record transformations as explicit operations/rules, not only prose such as "clean data".
- Distinguish source field, intermediate field, and app output field names.
- Mark removed fields and explain whether they were irrelevant, redundant, sensitive, invalid, or replaced by a derived value.
- Record join keys, cardinality expectations, deduplication rules, filters, aggregation grain, units, timezone, and null/default behavior.
- Track code/config/schema versions so the sample can be replayed or compared after changes.
- The app-ready contract should contain what consumers need, not every field that happened to exist upstream.

## Promotion

DEV is the authoring and validation environment. Promotion to PROD must be explicit and selective:

- Promote approved schemas, contracts, transformation specifications, validators, documentation, and safe synthetic fixtures.
- Promote sanitized real samples only when there is a documented operational need and approval.
- Exclude raw exports, local-only test data, secrets, environment files, internal machine details, and temporary profiling output by default.
- Use the promotion manifest and record source commit, release identifier, exact paths, and exclusions.
- A PROD release must not require DEV runtime URLs, credentials, or infrastructure identifiers.

See [the data architecture and promotion contract](../docs/data-architecture/README.md).
