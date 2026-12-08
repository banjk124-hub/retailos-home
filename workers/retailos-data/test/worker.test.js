import test from "node:test";
import assert from "node:assert/strict";
import { DATASET_HEADERS, DATASET_IDS, getDatasetObjectKey, validateDatasetRows } from "../index.js";

test("the five approved Seasonal source datasets keep their exact source headers", () => {
  assert.deepEqual(DATASET_IDS, ["ton-gia", "thay-doi-gia", "thung-lo", "date", "in-gia"]);
  assert.equal(DATASET_HEADERS["ton-gia"].length, 11);
  assert.equal(DATASET_HEADERS["thay-doi-gia"].length, 8);
  assert.equal(DATASET_HEADERS["thung-lo"].length, 6);
  assert.equal(DATASET_HEADERS.date.length, 7);
  assert.equal(DATASET_HEADERS["in-gia"].length, 4);
});

test("dataset validation preserves array-of-arrays and rejects header or width drift", () => {
  const headers = DATASET_HEADERS["in-gia"];
  assert.deepEqual(validateDatasetRows("in-gia", [headers, ["1", "8934563146153", "2026-12-05T15:02:17", "48e274fc"]]), {
    rows: 1,
    columns: 4
  });
  assert.throws(() => validateDatasetRows("in-gia", [["BARCODE"], ["123"]]), /header/i);
  assert.throws(() => validateDatasetRows("in-gia", [headers, ["1", "123"]]), /width/i);
  assert.throws(() => validateDatasetRows("unknown", [headers]), /array-of-arrays/i);
});

test("release object keys are immutable, version-scoped and dataset-scoped", () => {
  assert.equal(
    getDatasetObjectKey("20261208-0123456789abcdef", "ton-gia"),
    "releases/20261208-0123456789abcdef/ton-gia.json.gz"
  );
  assert.throws(() => getDatasetObjectKey("latest", "ton-gia"), /invalid/i);
  assert.throws(() => getDatasetObjectKey("20261208-0123456789abcdef", "other"), /invalid/i);
});

test("DEV Pages origin is allowed to establish the snapshot WebSocket while unknown origins are rejected", async () => {
  const worker = (await import("../index.js")).default;
  const env = {};
  const allowed = await worker.fetch(new Request("https://retailos-data-dev.go-retailos.workers.dev/ws", {
    method: "GET",
    headers: { Origin: "https://retailos-home-eah.pages.dev" }
  }), env);
  assert.equal(allowed.status, 401, "allowed origin should reach WebSocket authentication, not be rejected by origin policy");
  const blocked = await worker.fetch(new Request("https://retailos-data-dev.go-retailos.workers.dev/ws", {
    method: "GET",
    headers: { Origin: "https://untrusted.example" }
  }), env);
  assert.equal(blocked.status, 403, "unknown origin must remain blocked");
});
