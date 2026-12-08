import {
  commitSnapshotDatasets,
  getCachedSnapshotDatasets,
  SNAPSHOT_DATASET_IDS,
} from "./moduleDataService";
import type { SnapshotDatasetId } from "../../shared/contracts/moduleSnapshot";

const DATA_API_BASE_URL = import.meta.env.VITE_DATA_API_BASE_URL || "https://retailos-data-dev.go-retailos.workers.dev";
const APP_PROTOCOL = "retailos-snapshot-v1";
const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 60_000;
const DIAGNOSTICS_ENABLED = (import.meta.env.DEV ||
  DATA_API_BASE_URL.includes('retailos-data-dev')) &&
  new URLSearchParams(window.location.search).get('dataDiagnostics') === '1';
const DIAGNOSTICS_KEY = 'retailos:dev-snapshot-diagnostics:v1';
function recordDiagnostic(stage: string, detail?: string) {
  if (!DIAGNOSTICS_ENABLED) return;
  try {
    const previous = JSON.parse(localStorage.getItem(DIAGNOSTICS_KEY) || '[]');
    const events = Array.isArray(previous) ? previous : [];
    events.push({ at: new Date().toISOString(), stage, ...(detail ? { detail } : {}) });
    localStorage.setItem(DIAGNOSTICS_KEY, JSON.stringify(events.slice(-40)));
    window.dispatchEvent(new Event('retailos:dev-snapshot-diagnostic'));
  } catch { /* Diagnostics must never interrupt snapshot delivery. */ }
}

const DATASET_HEADERS: Record<SnapshotDatasetId, readonly string[]> = {
  "ton-gia": ["NGUỒN", "GOLDCODE", "TÊN SẢN PHẨM", "BARCODE", "TỒN", "GIÁ BÁN", "NGÀY CẬP NHẬT", "THÔNG TIN", "ẢNH BARCODE", "BANNER", "GIÁ BÁN HIỂN THỊ"],
  "thay-doi-gia": ["GOLDCODE", "BARCODE", "TÊN SẢN PHẨM", "GIÁ CŨ", "GIÁ MỚI", "NGÀY", "PRICE_TYPE", "SOURCE"],
  "thung-lo": ["CG", "BARCODE", "TÊN", "GIÁ", "GIÁ BÁN HIỆN TẠI", "NGÀY CẬP NHẬT"],
  date: ["GOLDCODE", "BARCODE", "TÊN SẢN PHẨM", "DATE", "SL", "NGÀY CẦN BÁO", "CẢNH BÁO"],
  "in-gia": ["STT", "BARCODE", "NGÀY", "ID"],
};

type DatasetManifestEntry = {
  rows: number;
  columns: number;
  sha256: string;
};

type SnapshotReleaseMessage = {
  type: "snapshot.release";
  schemaVersion: 1;
  releaseId: string;
  snapshotDate: string;
  publishedAt: string;
  datasets: Record<SnapshotDatasetId, DatasetManifestEntry>;
};

type AccessTokenProvider = () => Promise<string | null>;

function isReleaseMessage(value: unknown): value is SnapshotReleaseMessage {
  if (!value || typeof value !== "object") return false;
  const release = value as Partial<SnapshotReleaseMessage>;
  if (release.type !== "snapshot.release" || release.schemaVersion !== 1 ||
      typeof release.releaseId !== "string" || !/^\d{8}-[a-f0-9]{16}$/.test(release.releaseId) ||
      typeof release.snapshotDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(release.snapshotDate) ||
      !release.datasets || typeof release.datasets !== "object") return false;

  return SNAPSHOT_DATASET_IDS.every((datasetId) => {
    const entry = release.datasets?.[datasetId];
    return !!entry && Number.isInteger(entry.rows) && entry.rows >= 0 &&
      Number.isInteger(entry.columns) && entry.columns === DATASET_HEADERS[datasetId].length &&
      typeof entry.sha256 === "string" && /^[a-f0-9]{64}$/.test(entry.sha256);
  });
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function decodeDataset(datasetId: SnapshotDatasetId, bytes: ArrayBuffer, expected: DatasetManifestEntry): Promise<unknown[][]> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Thiết bị không hỗ trợ giải nén snapshot gzip.");
  }
  const actualSha = await sha256Hex(bytes);
  if (actualSha !== expected.sha256) throw new Error("Checksum không khớp cho dataset " + datasetId + ".");

  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const text = await new Response(stream).text();
  const value: unknown = JSON.parse(text);
  if (!Array.isArray(value) || !Array.isArray(value[0])) {
    throw new Error("Dataset " + datasetId + " không có cấu trúc array-of-arrays hợp lệ.");
  }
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


function isCompleteSnapshotCache(cached: Awaited<ReturnType<typeof getCachedSnapshotDatasets>>): boolean {
  if (cached.length !== SNAPSHOT_DATASET_IDS.length) return false;
  const releaseIds = new Set(cached.map((item) => item.releaseId));
  if (releaseIds.size !== 1 || !cached[0]?.releaseId) return false;
  return SNAPSHOT_DATASET_IDS.every((datasetId) => {
    const record = cached.find((item) => item.datasetId === datasetId);
    const headers = DATASET_HEADERS[datasetId];
    if (!record || !Array.isArray(record.data) || record.data.length < 1 || !Array.isArray(record.data[0])) return false;
    if (record.data[0].length !== headers.length || record.data[0].some((value, index) => value !== headers[index])) return false;
    return record.data.slice(1).every((row) => Array.isArray(row) && row.length === headers.length);
  });
}

export function startSnapshotReleaseRuntime(getAccessToken: AccessTokenProvider): {
  reconnect: () => void;
  stop: () => void;
} {
  let stopped = false;
  let cacheReady = false;
  let startupCheckInFlight = false;
  let socket: WebSocket | null = null;
  let connectionTimeoutTimer: number | null = null;
  let connecting = false;
  let connectGeneration = 0;
  let reconnectAttempt = 0;
  let reconnectTimer: number | null = null;
  let stableConnectionTimer: number | null = null;
  let retryTimer: number | null = null;
  let retryCount = 0;
  let websocketProbeCompleted = false;
  let pendingRelease: SnapshotReleaseMessage | null = null;
  let applyingRelease = false;
  let activeDownload: AbortController | null = null;

  const clearReconnectTimer = () => {
    if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  };

  const clearStableConnectionTimer = () => {
    if (stableConnectionTimer !== null) window.clearTimeout(stableConnectionTimer);
    stableConnectionTimer = null;
  };

  const clearRetryTimer = () => {
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    retryTimer = null;
  };

  const clearConnectionTimeout = () => {
    if (connectionTimeoutTimer !== null) window.clearTimeout(connectionTimeoutTimer);
    connectionTimeoutTimer = null;
  };

  const closeSocket = (reason: string) => {
    clearConnectionTimeout();
    if (!socket) return;
    const previous = socket;
    socket = null;
    previous.onclose = null;
    previous.onerror = null;
    previous.onmessage = null;
    previous.onopen = null;
    try { previous.close(1000, reason); } catch {}
  };

  const applyRelease = async (release: SnapshotReleaseMessage) => {
    recordDiagnostic("release-processing", release.releaseId);
    const cached = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
    if (cached.length === SNAPSHOT_DATASET_IDS.length &&
        cached.every((dataset) => dataset.releaseId === release.releaseId)) {
      recordDiagnostic("cache-already-current", release.releaseId + " · " + cached.length + "/5 datasets");
      return;
    }

    const token = await getAccessToken();
    if (!token) throw new Error("Không có phiên xác thực để tải snapshot.");

    recordDiagnostic("download-start", release.releaseId + " · 5 datasets");
    const controller = new AbortController();
    activeDownload = controller;
    try {
      const entries = await Promise.all(SNAPSHOT_DATASET_IDS.map(async (datasetId) => {
        const metadata = release.datasets[datasetId];
        const endpoint = new URL(
          "/v1/datasets/" + encodeURIComponent(release.releaseId) + "/" + encodeURIComponent(datasetId),
          DATA_API_BASE_URL,
        );
        const response = await fetch(endpoint, {
          method: "GET",
          cache: "no-store",
          headers: {
            Accept: "application/gzip",
            Authorization: "Bearer " + token,
          },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Tải " + datasetId + " thất bại (HTTP " + response.status + ").");
        const responseSha = response.headers.get("x-dataset-sha256");
        if (responseSha && responseSha !== metadata.sha256) throw new Error("Manifest và object checksum không khớp: " + datasetId + ".");
        const compressed = await response.arrayBuffer();
        const data = await decodeDataset(datasetId, compressed, metadata);
        recordDiagnostic("dataset-verified", datasetId + " · " + (data.length - 1) + " rows · " + metadata.columns + " columns");
        return [datasetId, data] as const;
      }));

      if (stopped || controller.signal.aborted) return;
      const datasets = Object.fromEntries(entries) as Record<SnapshotDatasetId, unknown[][]>;
      recordDiagnostic("indexeddb-commit-start", release.releaseId);
      await commitSnapshotDatasets(release.releaseId, release.snapshotDate, datasets);
      const persisted = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
      const verified = persisted.length === SNAPSHOT_DATASET_IDS.length && persisted.every((dataset) =>
        dataset.releaseId === release.releaseId && Array.isArray(dataset.data) &&
        dataset.data.length - 1 === release.datasets[dataset.datasetId].rows);
      if (!verified) throw new Error("IndexedDB read-back verification failed after snapshot commit.");
      recordDiagnostic("indexeddb-readback-verified", release.releaseId + " · " + persisted.length + "/5 datasets");
    } finally {
      if (activeDownload === controller) activeDownload = null;
    }
  };

  const processPendingRelease = async () => {
    if (applyingRelease || stopped) return;
    applyingRelease = true;
    try {
      while (pendingRelease && !stopped) {
        const release = pendingRelease;
        pendingRelease = null;
        try {
          await applyRelease(release);
          const cached = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
          cacheReady = isCompleteSnapshotCache(cached) && cached.every((item) => item.releaseId === release.releaseId);
          if (cacheReady) {
            recordDiagnostic("snapshot-ready-local", release.releaseId + " · 5/5 datasets");
            closeSocket("Snapshot cache ready");
          }
          retryCount = 0;
        } catch (error) {
          if (stopped) break;
          recordDiagnostic("release-failed", error instanceof Error ? error.message : "Unknown error");
          closeSocket("Snapshot download failed; retry is bounded");
          console.warn("[RetailOS Snapshot Runtime] Snapshot update retained the previous cache.", error);
          retryCount += 1;
          if (retryCount <= 3) {
            pendingRelease = release;
            clearRetryTimer();
            retryTimer = window.setTimeout(() => {
              retryTimer = null;
              void processPendingRelease();
            }, retryCount * 5_000);
          } else {
            retryCount = 0;
          }
          break;
        }
      }
    } finally {
      applyingRelease = false;
    }
  };

  const connect = async () => {
    if (stopped || cacheReady || !navigator.onLine || connecting ||
        (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING))) return;
    connecting = true;
    recordDiagnostic("websocket-connecting");
    const generation = ++connectGeneration;
    let token: string | null = null;
    try {
      token = await getAccessToken();
    } catch (error) {
      console.warn("[RetailOS Snapshot Runtime] Could not read the current auth session.", error);
    }
    if (stopped || generation !== connectGeneration) {
      connecting = false;
      return;
    }
    if (!token) {
      connecting = false;
      return;
    }

    if (DIAGNOSTICS_ENABLED && !websocketProbeCompleted) {
      // Probe Auth directly before Data Worker so a downstream 503 can be
      // attributed to the auth endpoint rather than guessed from the login state.
      try {
        const authProbe = await fetch("https://retailos-auth-dev.go-retailos.workers.dev/auth/me", {
          method: "GET",
          cache: "no-store",
          headers: { Authorization: "Bearer " + token, Accept: "application/json" },
        });
        const authBody = await authProbe.text();
        let authDetail = authBody;
        try {
          const parsed = JSON.parse(authBody);
          authDetail = JSON.stringify(parsed);
        } catch { /* Preserve a short plain-text response. */ }
        recordDiagnostic("auth-session-preflight", "HTTP " + authProbe.status + " · " + authDetail.slice(0, 500));
      } catch (error) {
        recordDiagnostic("auth-session-preflight-failed", error instanceof Error ? error.message : "Network/CORS request failed");
      }

      try {
        const probeUrl = new URL("/v1/ws-check", DATA_API_BASE_URL);
        const probeResponse = await fetch(probeUrl, {
          method: "GET",
          cache: "no-store",
          headers: { Authorization: "Bearer " + token, Accept: "application/json" },
        });
        const probeBody = await probeResponse.text();
        let probeDetail = probeBody;
        try {
          const parsed = JSON.parse(probeBody);
          probeDetail = JSON.stringify(parsed);
        } catch { /* Preserve a short plain-text failure response. */ }
        recordDiagnostic("websocket-preflight", "HTTP " + probeResponse.status + " · " + probeDetail.slice(0, 500));
        // Any HTTP response (including 401/503) is useful diagnostic evidence.
        websocketProbeCompleted = true;
      } catch (error) {
        // A browser-level fetch failure gives no HTTP status. Keep the probe eligible
        // for the next reconnect instead of permanently suppressing diagnostics.
        recordDiagnostic("websocket-preflight-failed", error instanceof Error ? error.message : "Network error");
      }
    }

    const endpoint = new URL("/ws", DATA_API_BASE_URL);
    endpoint.protocol = endpoint.protocol === "https:" ? "wss:" : "ws:";
    try {
      const nextSocket = new WebSocket(endpoint, [APP_PROTOCOL, "bearer." + token]);
      socket = nextSocket;
      nextSocket.onopen = () => {
        if (socket !== nextSocket) return;
        connecting = false;
        clearStableConnectionTimer();
        recordDiagnostic("websocket-connected", "protocol=" + (nextSocket.protocol || "none"));
        clearConnectionTimeout();
        connectionTimeoutTimer = window.setTimeout(() => {
          connectionTimeoutTimer = null;
          if (socket === nextSocket) {
            recordDiagnostic("release-check-timeout", "No release signal received; connection closed");
            closeSocket("Snapshot release check timeout");
          }
        }, 10_000);
        // Reset exponential backoff only after a genuinely stable connection.
        stableConnectionTimer = window.setTimeout(() => {
          stableConnectionTimer = null;
          reconnectAttempt = 0;
        }, 15_000);
      };
      nextSocket.onmessage = (event) => {
        if (socket !== nextSocket || typeof event.data !== "string") return;
        try {
          const message: unknown = JSON.parse(event.data);
          if (!isReleaseMessage(message)) return;
          clearConnectionTimeout();
          pendingRelease = message;
          recordDiagnostic("release-received", message.releaseId);
          retryCount = 0;
          clearRetryTimer();
          void processPendingRelease();
        } catch (error) {
          console.warn("[RetailOS Snapshot Runtime] Ignored an invalid release signal.", error);
        }
      };
      nextSocket.onerror = () => {
        if (socket !== nextSocket) return;
        recordDiagnostic("websocket-error", "readyState=" + nextSocket.readyState + " · browser không cung cấp HTTP handshake status");
        // Let the browser deliver the authoritative close event; do not force a second close.
      };
      nextSocket.onclose = (event) => {
        if (socket !== nextSocket) return;
        socket = null;
        connecting = false;
        clearStableConnectionTimer();
        clearConnectionTimeout();
        recordDiagnostic("websocket-disconnected", "code=" + event.code + " · clean=" + event.wasClean + (event.reason ? " · reason=" + event.reason : ""));
      };
    } catch (error) {
      connecting = false;
      console.warn("[RetailOS Snapshot Runtime] One-shot release check failed.", error);
    }
  };

  const checkAndConnect = async () => {
    if (stopped || startupCheckInFlight || cacheReady || !navigator.onLine) return;
    startupCheckInFlight = true;
    try {
      const cached = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
      if (isCompleteSnapshotCache(cached)) {
        cacheReady = true;
        recordDiagnostic("cache-ready-local", cached[0]?.releaseId + " · 5/5 datasets · Cloud check skipped");
        closeSocket("Shared snapshot cache already complete");
        return;
      }
      recordDiagnostic("cache-incomplete", cached.length + "/5 datasets · one-shot release check required");
      void connect();
    } catch (error) {
      recordDiagnostic("cache-read-failed", error instanceof Error ? error.message : "IndexedDB read failed");
      // A failed local read is not treated as an empty cache; retry only on the next foreground/online event.
    } finally {
      startupCheckInFlight = false;
    }
  };

  const reconnect = () => {
    if (stopped) return;
    connectGeneration += 1;
    connecting = false;
    closeSocket("RetailOS requested a one-shot cache check");
    void checkAndConnect();
  };

  const handleOnline = () => reconnect();
  const handleVisibility = () => {
    if (document.visibilityState === "visible" && !cacheReady &&
        (!socket || socket.readyState === WebSocket.CLOSED)) reconnect();
  };

  window.addEventListener("online", handleOnline);
  document.addEventListener("visibilitychange", handleVisibility);
  void checkAndConnect();

  return {
    reconnect,
    stop: () => {
      stopped = true;
      clearReconnectTimer();
      clearStableConnectionTimer();
      clearConnectionTimeout();
      clearRetryTimer();
      activeDownload?.abort();
      activeDownload = null;
      pendingRelease = null;
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibility);
      closeSocket("RetailOS snapshot runtime stopped");
    },
  };
}