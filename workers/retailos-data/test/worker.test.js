import test from "node:test";
import assert from "node:assert/strict";
import dataWorker, { assertAllowedOrigin, DATASET_HEADERS, DATASET_IDS, extractBearerToken, getDatasetObjectKey, SnapshotHub, validateDatasetRows } from "../index.js";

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

test("DEV Pages origin is allowed for snapshot WebSocket while unknown origins remain blocked", () => {
  assert.doesNotThrow(() => assertAllowedOrigin(new Request("https://retailos-data-dev.go-retailos.workers.dev/ws", {
    headers: { Origin: "https://retailos-home-eah.pages.dev" }
  })));
  assert.throws(() => assertAllowedOrigin(new Request("https://retailos-data-dev.go-retailos.workers.dev/ws", {
    headers: { Origin: "https://untrusted.example" }
  })), /Origin is not allowed/);
});


test("snapshot hub exposes a non-mutating health probe", async () => {
  const hub = new SnapshotHub({ storage: { get: async () => null } });
  const response = await hub.fetch(new Request("https://snapshot-hub/health"));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: "snapshot-hub" });
});


test("extractBearerToken parses standard Authorization headers", () => {
  assert.equal(extractBearerToken("Bearer abc.def.ghi"), "abc.def.ghi");
  assert.equal(extractBearerToken("bearer token-value"), "token-value");
  assert.equal(extractBearerToken("Basic abc"), "");
  assert.equal(extractBearerToken(""), "");
});


test("snapshot hub returns the durable latest release through a read-only discovery route", async () => {
  const release = {
    type: "snapshot.release",
    schemaVersion: 1,
    releaseId: "20261209-0123456789abcdef",
    snapshotDate: "2026-12-09",
    publishedAt: "2026-12-09T01:00:00.000Z",
    datasets: {}
  };
  const hub = new SnapshotHub({ storage: { get: async (key) => key === "latestRelease" ? release : null } });
  const response = await hub.fetch(new Request("https://snapshot-hub/latest"));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { release });
});

test("authenticated latest-release API rejects missing auth and returns persisted release", async () => {
  const release = { type: "snapshot.release", releaseId: "20261209-0123456789abcdef" };
  const env = {
    AUTH_SERVICE: { fetch: async () => new Response(JSON.stringify({ ok: true }), { status: 200 }) },
    SNAPSHOT_HUB: {
      idFromName: () => "retailos-snapshot",
      get: () => ({ fetch: async () => new Response(JSON.stringify({ release }), { status: 200 }) })
    }
  };
  const missing = await dataWorker.fetch(new Request("https://retailos-data-dev.go-retailos.workers.dev/v1/latest", {
    headers: { Origin: "https://retailos-home-eah.pages.dev" }
  }), env);
  assert.equal(missing.status, 401);

  const response = await dataWorker.fetch(new Request("https://retailos-data-dev.go-retailos.workers.dev/v1/latest", {
    headers: {
      Origin: "https://retailos-home-eah.pages.dev",
      Authorization: "Bearer valid-session"
    }
  }), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { release });
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://retailos-home-eah.pages.dev");
});
