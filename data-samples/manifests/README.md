# Sample and promotion manifests

This directory records dataset/sample inventory and explicit DEV-to-PROD promotion selections.

Do not add a manifest entry until the corresponding sample or schema exists and has been reviewed. Promotion manifests must list exact paths; wildcard promotion is not allowed for data samples.

Recommended release manifest fields:

- release_id
- source_repository
- source_commit
- target_repository
- approved_by
- created_at
- include_paths
- exclude_paths
- validation_results
- notes

Raw operational exports, secrets, environment-specific configuration, and unreviewed samples are excluded by default.
