import test from "node:test";
import assert from "node:assert/strict";
import { assertAllowedOrigin, cleanupSnapshotReleases, DATASET_HEADERS, DATASET_IDS, extractBearerToken, getDatasetObjectKey, planSnapshotReleaseRetention, SnapshotHub, validateDatasetRows } from "../index.js";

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
  for (const origin of [
    "https://feat-tet-hamper-self-select.retailos-home-eah.pages.dev",
    "https://fix-dp-02-05-integrity-recovery-events.retailos-home-eah.pages.dev"
  ]) {
    assert.doesNotThrow(() => assertAllowedOrigin(new Request("https://retailos-data-dev.go-retailos.workers.dev/ws", {
      headers: { Origin: origin }
    })));
  }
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


test("snapshot retention keeps the two newest committed snapshot dates and every release on those dates", () => {
  const releases = [
    { releaseId: "20261211-aaaaaaaaaaaaaaaa", snapshotDates: ["2026-12-11"], hasManifest: true },
    { releaseId: "20261211-bbbbbbbbbbbbbbbb", snapshotDates: ["2026-12-11"], hasManifest: true },
    { releaseId: "20261210-cccccccccccccccc", snapshotDates: ["2026-12-10"], hasManifest: true },
    { releaseId: "20261209-dddddddddddddddd", snapshotDates: ["2026-12-09"], hasManifest: true },
    { releaseId: "20261208-eeeeeeeeeeeeeeee", snapshotDates: ["2026-12-08"], hasManifest: false },
    { releaseId: "20261207-ffffffffffffffff", snapshotDates: [], hasManifest: true },
    { releaseId: "20261207-2222222222222222", snapshotDates: ["2026-12-07"], hasManifest: false, hasAmbiguousMetadata: true },
    { releaseId: "20261206-1111111111111111", snapshotDates: ["2026-12-06", "2026-12-11"], hasManifest: true },
  ];
  const plan = planSnapshotReleaseRetention(releases, "20261211-aaaaaaaaaaaaaaaa", "2026-12-11");
  assert.deepEqual(plan.retainedSnapshotDates, ["2026-12-11", "2026-12-10"]);
  assert.deepEqual(plan.deleteReleaseIds, ["20261209-dddddddddddddddd", "20261208-eeeeeeeeeeeeeeee"]);
  assert.ok(!plan.deleteReleaseIds.includes("20261211-aaaaaaaaaaaaaaaa"));
  assert.ok(!plan.deleteReleaseIds.includes("20261206-1111111111111111"));
  assert.ok(!plan.deleteReleaseIds.includes("20261207-2222222222222222"));
});

test("R2 cleanup paginates releases/ only, protects latest pointer and keeps previous snapshot date", async () => {
  const pages = [
    { objects: [
      { key: "releases/20261211-aaaaaaaaaaaaaaaa/manifest.json", customMetadata: { snapshotDate: "2026-12-11" } },
      { key: "releases/20261211-aaaaaaaaaaaaaaaa/ton-gia.json.gz", customMetadata: { snapshotDate: "2026-12-11" } },
      { key: "releases/20261211-bbbbbbbbbbbbbbbb/manifest.json", customMetadata: { snapshotDate: "2026-12-11" } },
    ], truncated: true, cursor: "page-2" },
    { objects: [
      { key: "releases/20261210-cccccccccccccccc/manifest.json", customMetadata: { snapshotDate: "2026-12-10" } },
      { key: "releases/20261209-dddddddddddddddd/manifest.json", customMetadata: { snapshotDate: "2026-12-09" } },
      { key: "releases/20261209-dddddddddddddddd/ton-gia.json.gz", customMetadata: { snapshotDate: "2026-12-09" } },
      { key: "releases/20261208-eeeeeeeeeeeeeeee/ton-gia.json.gz", customMetadata: { snapshotDate: "2026-12-08" } },
      { key: "releases/20261206-1111111111111111/manifest.json", customMetadata: {} },
    ], truncated: false }
  ];
  const listCalls = [], deleted = [];
  const env = {
    SNAPSHOT_HUB: { idFromName: (name) => name, get: () => ({ fetch: async (url) => {
      assert.equal(url, "https://snapshot-hub/latest");
      return Response.json({ latestRelease: { releaseId: "20261211-aaaaaaaaaaaaaaaa", snapshotDate: "2026-12-11" } });
    } }) },
    SNAPSHOTS: {
      list: async (options) => { listCalls.push(options); assert.equal(options.prefix, "releases/"); return pages[listCalls.length - 1]; },
      delete: async (keys) => { deleted.push(...keys); }
    }
  };
  const result = await cleanupSnapshotReleases(env);
  assert.equal(listCalls.length, 2);
  assert.equal(listCalls[1].cursor, "page-2");
  assert.deepEqual(result.retainedSnapshotDates, ["2026-12-11", "2026-12-10"]);
  assert.equal(result.protectedReleaseId, "20261211-aaaaaaaaaaaaaaaa");
  assert.deepEqual(result.deletedReleaseIds, ["20261209-dddddddddddddddd", "20261208-eeeeeeeeeeeeeeee"]);
  assert.deepEqual(deleted, [
    "releases/20261209-dddddddddddddddd/manifest.json",
    "releases/20261209-dddddddddddddddd/ton-gia.json.gz",
    "releases/20261208-eeeeeeeeeeeeeeee/ton-gia.json.gz"
  ]);
});


test("retention skips destructive work without a valid latest pointer", async () => {
  let listCalls = 0;
  let deleteCalls = 0;
  const env = {
    SNAPSHOT_HUB: {
      idFromName: (name) => name,
      get: () => ({ fetch: async () => Response.json({ latestRelease: null }) })
    },
    SNAPSHOTS: {
      list: async () => { listCalls += 1; throw new Error("R2 must not be listed"); },
      delete: async () => { deleteCalls += 1; }
    }
  };
  const result = await cleanupSnapshotReleases(env);
  assert.equal(result.skipped, "no-valid-latest-release");
  assert.equal(listCalls, 0);
  assert.equal(deleteCalls, 0);
});
