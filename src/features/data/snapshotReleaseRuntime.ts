import {
  commitSnapshotDatasets,
  getCachedSnapshotDatasets,
  SNAPSHOT_DATASET_IDS,
} from "./moduleDataService";
import type { SnapshotDatasetId } from "../../shared/contracts/moduleSnapshot";

const DATA_API_BASE_URL = import.meta.env.VITE_DATA_API_BASE_URL || "https://retailos-data-dev.go-retailos.workers.dev";
const DIAGNOSTICS_ENABLED = (import.meta.env.DEV ||
  DATA_API_BASE_URL.includes("retailos-data-dev")) &&
  new URLSearchParams(window.location.search).get("dataDiagnostics") === "1";
const DIAGNOSTICS_KEY = "retailos:dev-snapshot-diagnostics:v1";

function recordDiagnostic(stage: string, detail?: string) {
  if (!DIAGNOSTICS_ENABLED) return;
  try {
    const previous = JSON.parse(localStorage.getItem(DIAGNOSTICS_KEY) || "[]");
    const events = Array.isArray(previous) ? previous : [];
    events.push({ at: new Date().toISOString(), stage, ...(detail ? { detail } : {}) });
    localStorage.setItem(DIAGNOSTICS_KEY, JSON.stringify(events.slice(-40)));
    window.dispatchEvent(new Event("retailos:dev-snapshot-diagnostic"));
  } catch { /* Diagnostics must never interrupt snapshot delivery. */ }
}

const DATASET_HEADERS: Record<SnapshotDatasetId, readonly string[]> = {
  "ton-gia": ["NGUỒN", "GOLDCODE", "TÊN SẢN PHẨM", "BARCODE", "TỒN", "GIÁ BÁN", "NGÀY CẬP NHẬT", "THÔNG TIN", "ẢNH BARCODE", "BANNER", "GIÁ BÁN HIỂN THỊ"],
  "thay-doi-gia": ["GOLDCODE", "BARCODE", "TÊN SẢN PHẨM", "GIÁ CŨ", "GIÁ MỚI", "NGÀY", "PRICE_TYPE", "SOURCE"],
  "thung-lo": ["CG", "BARCODE", "TÊN", "GIÁ", "GIÁ BÁN HIỆN TẠI", "NGÀY CẬP NHẬT"],
  date: ["GOLDCODE", "BARCODE", "TÊN SẢN PHẨM", "DATE", "SL", "NGÀY CẦN BÁO", "CẢNH BÁO"],
  "in-gia": ["STT", "BARCODE", "NGÀY", "ID"],
};

type DatasetManifestEntry = { rows: number; columns: number; sha256: string };
type SnapshotRelease = {
  type: "snapshot.release";
  schemaVersion: 1;
  releaseId: string;
  snapshotDate: string;
  publishedAt: string;
  datasets: Record<SnapshotDatasetId, DatasetManifestEntry>;
};
type AccessTokenProvider = () => Promise<string | null>;

function isReleaseMessage(value: unknown): value is SnapshotRelease {
  if (!value || typeof value !== "object") return false;
  const release = value as Partial<SnapshotRelease>;
  if (release.type !== "snapshot.release" || release.schemaVersion !== 1 ||
      typeof release.releaseId !== "string" || !/^\d{8}-[a-f0-9]{16}$/.test(release.releaseId) ||
      typeof release.snapshotDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(release.snapshotDate) ||
      !release.datasets || typeof release.datasets !== "object") return false;
  return SNAPSHOT_DATASET_IDS.every((id) => {
    const entry = release.datasets?.[id];
    return !!entry && Number.isInteger(entry.rows) && entry.rows >= 0 &&
      Number.isInteger(entry.columns) && entry.columns === DATASET_HEADERS[id].length &&
      typeof entry.sha256 === "string" && /^[a-f0-9]{64}$/.test(entry.sha256);
  });
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function decodeDataset(datasetId: SnapshotDatasetId, bytes: ArrayBuffer, expected: DatasetManifestEntry): Promise<unknown[][]> {
  if (typeof DecompressionStream === "undefined") throw new Error("Thiết bị không hỗ trợ giải nén snapshot gzip.");
  if (await sha256Hex(bytes) !== expected.sha256) throw new Error("Checksum không khớp cho dataset " + datasetId + ".");
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const value: unknown = JSON.parse(await new Response(stream).text());
  if (!Array.isArray(value) || !Array.isArray(value[0])) throw new Error("Dataset " + datasetId + " không có cấu trúc array-of-arrays hợp lệ.");
  const headers = DATASET_HEADERS[datasetId];
  if (value[0].length !== headers.length || value[0].some((header, index) => header !== headers[index])) {
    throw new Error("Header dataset " + datasetId + " không khớp nguồn.");
  }
  for (let index = 1; index < value.length; index += 1) {
    if (!Array.isArray(value[index]) || value[index].length !== headers.length) {
      throw new Error("Độ rộng dòng không hợp lệ trong dataset " + datasetId + ".");
    }
  }
  if (value.length - 1 !== expected.rows || headers.length !== expected.columns) {
    throw new Error("Số dòng hoặc số cột không khớp manifest cho dataset " + datasetId + ".");
  }
  return value as unknown[][];
}

export function startSnapshotReleaseRuntime(getAccessToken: AccessTokenProvider): {
  reconnect: () => void;
  stop: () => void;
} {
  let stopped = false;
  let checkInFlight = false;
  let retryTimer: number | null = null;
  let retryCount = 0;
  let activeDownload: AbortController | null = null;

  const clearRetry = () => {
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    retryTimer = null;
  };

  const applyRelease = async (release: SnapshotRelease, token: string) => {
    const cached = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
    const complete = cached.length === SNAPSHOT_DATASET_IDS.length &&
      SNAPSHOT_DATASET_IDS.every((id) => cached.some((item) =>
        item.datasetId === id && item.releaseId === release.releaseId));
    if (complete) {
      recordDiagnostic("cache-already-current", release.releaseId + " · 5/5 datasets");
      return;
    }

    recordDiagnostic("download-start", release.releaseId + " · 5 datasets");
    const controller = new AbortController();
    activeDownload = controller;
    try {
      const entries = await Promise.all(SNAPSHOT_DATASET_IDS.map(async (datasetId) => {
        const metadata = release.datasets[datasetId];
        const endpoint = new URL("/v1/datasets/" + encodeURIComponent(release.releaseId) + "/" + encodeURIComponent(datasetId), DATA_API_BASE_URL);
        const response = await fetch(endpoint, {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/gzip", Authorization: "Bearer " + token },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Tải " + datasetId + " thất bại (HTTP " + response.status + ").");
        const responseSha = response.headers.get("x-dataset-sha256");
        if (responseSha && responseSha !== metadata.sha256) throw new Error("Manifest và object checksum không khớp: " + datasetId + ".");
        const data = await decodeDataset(datasetId, await response.arrayBuffer(), metadata);
        recordDiagnostic("dataset-verified", datasetId + " · " + (data.length - 1) + " rows · " + metadata.columns + " columns");
        return [datasetId, data] as const;
      }));
      if (stopped || controller.signal.aborted) return;
      const datasets = Object.fromEntries(entries) as Record<SnapshotDatasetId, unknown[][]>;
      recordDiagnostic("indexeddb-commit-start", release.releaseId);
      await commitSnapshotDatasets(release.releaseId, release.snapshotDate, datasets);
      const persisted = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
      const verified = persisted.length === SNAPSHOT_DATASET_IDS.length && persisted.every((item) =>
        item.releaseId === release.releaseId && Array.isArray(item.data) &&
        item.data.length - 1 === release.datasets[item.datasetId].rows);
      if (!verified) throw new Error("IndexedDB read-back verification failed after snapshot commit.");
      recordDiagnostic("indexeddb-readback-verified", release.releaseId + " · " + persisted.length + "/5 datasets");
    } finally {
      if (activeDownload === controller) activeDownload = null;
    }
  };

  const discoverLatestRelease = async () => {
    if (stopped || checkInFlight || !navigator.onLine) return;
    checkInFlight = true;
    try {
      const token = await getAccessToken();
      if (!token) return;
      const endpoint = new URL("/v1/latest", DATA_API_BASE_URL);
      const response = await fetch(endpoint, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json", Authorization: "Bearer " + token },
      });
      if (!response.ok) throw new Error("Latest Snapshot discovery failed (HTTP " + response.status + ").");
      const payload: unknown = await response.json();
      if (!payload || typeof payload !== "object" || !("release" in payload)) {
        throw new Error("Latest Snapshot discovery returned an invalid response.");
      }
      const latest = (payload as { release: unknown }).release;
      if (latest === null) {
        recordDiagnostic("latest-release-empty");
        return;
      }
      if (!isReleaseMessage(latest)) throw new Error("Latest Snapshot manifest is invalid.");
      recordDiagnostic("latest-release-discovered", latest.releaseId);
      await applyRelease(latest, token);
      retryCount = 0;
      clearRetry();
    } catch (error) {
      if (stopped) return;
      recordDiagnostic("discovery-or-sync-failed", error instanceof Error ? error.message : "Unknown error");
      console.warn("[RetailOS Snapshot Runtime] Background Snapshot discovery/sync failed; last-known-good cache retained.", error);
      retryCount += 1;
      if (retryCount <= 3) {
        clearRetry();
        retryTimer = window.setTimeout(() => {
          retryTimer = null;
          void discoverLatestRelease();
        }, retryCount * 5_000);
      } else {
        retryCount = 0;
      }
    } finally {
      checkInFlight = false;
    }
  };

  const handleOnline = () => {
    clearRetry();
    void discoverLatestRelease();
  };
  const handleVisibility = () => {
    if (document.visibilityState === "visible") {
      clearRetry();
      void discoverLatestRelease();
    }
  };

  window.addEventListener("online", handleOnline);
  document.addEventListener("visibilitychange", handleVisibility);
  void discoverLatestRelease();

  return {
    reconnect: () => {
      if (stopped) return;
      clearRetry();
      void discoverLatestRelease();
    },
    stop: () => {
      stopped = true;
      clearRetry();
      activeDownload?.abort();
      activeDownload = null;
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibility);
    },
  };
}
