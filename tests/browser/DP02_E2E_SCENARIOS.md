# DP-02 Browser End-to-End Scenarios

The `snapshot-dp02-e2e.spec.ts` suite runs the production Snapshot Release Runtime in Chromium against a deterministic synthetic WebSocket and gzip dataset transport.

Scenarios:
- Complete five-dataset release: manifest validation, authenticated release signal, gzip, SHA-256, source headers/row widths, durable checkpoints, active cache commit, read-back and journal finalization.
- HTTP 503 on one dataset: retry only the failed dataset and preserve the previous active release until the next release is complete.
- Corrupted compressed bytes: reject the checksum and fetch the dataset again.
- Reload after the durable `downloaded` checkpoint: reuse persisted compressed bytes without a second GET.
- Reset during a paused transfer: clear only Snapshot keys, reconnect and rediscover the persisted latest release.
- Invalid source header: reject the release without activating a partial dataset set.

All fixtures are synthetic and local to the Playwright browser context. No Apps Script, real release publication, Cloud object mutation or Production endpoint is used.
