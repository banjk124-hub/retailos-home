import {
  commitSnapshotDatasets,
  getCachedSnapshotDatasets,
  getSnapshotTransferRecords,
  markSnapshotTransfersCommitted,
  putSnapshotTransferRecord,
  putSnapshotTransferRecords,
  SNAPSHOT_DATASET_IDS,
} from "./moduleDataService";
import type { SnapshotDatasetId } from "../../shared/contracts/moduleSnapshot";
import type { SnapshotTransferRecord } from "./moduleDataService";

const DATA_API_BASE_URL = import.meta.env.VITE_DATA_API_BASE_URL || "https://retailos-data-dev.go-retailos.workers.dev";
const APP_PROTOCOL = "retailos-snapshot-v1";
const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 60_000;
const DIAGNOSTICS_ENABLED = (import.meta.env.DEV ||
  DATA_API_BASE_URL.includes('retailos-data-dev')) &&
  new URLSearchParams(window.location.search).get('dataDiagnostics') === '1';
const DIAGNOSTICS_KEY = 'retailos:dev-snapshot-diagnostics:v1';
const FAULT_INJECTION_KEY = 'retailos:dev-snapshot-fault:v1';
type SnapshotFault = { mode: 'http-503-once' | 'checksum-corrupt-once' | 'pause-before-download-once' | 'pause-after-checkpoint-once' | 'delay-10s-once'; datasetId: SnapshotDatasetId };
function consumeSnapshotFault(datasetId: SnapshotDatasetId): SnapshotFault['mode'] | null {
  if (!DIAGNOSTICS_ENABLED) return null;
  try {
    const raw = localStorage.getItem(FAULT_INJECTION_KEY);
    if (!raw) return null;
    const fault = JSON.parse(raw) as Partial<SnapshotFault>;
    if (fault.datasetId !== datasetId ||
        (fault.mode !== 'http-503-once' && fault.mode !== 'checksum-corrupt-once' && fault.mode !== 'pause-before-download-once' && fault.mode !== 'pause-after-checkpoint-once' && fault.mode !== 'delay-10s-once')) return null;
    localStorage.removeItem(FAULT_INJECTION_KEY);
    recordDiagnostic('fault-injection-consumed', fault.mode + ' · ' + datasetId);
    return fault.mode;
  } catch { return null; }
}


function waitForDiagnosticResume(datasetId: SnapshotDatasetId, signal: AbortSignal, stage = 'dataset-paused-before-download'): Promise<void> {
  recordDiagnostic(stage, datasetId + ' · chờ thao tác Resume trong DEV diagnostics');
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      window.removeEventListener('retailos:dev-snapshot-resume', resume);
      signal.removeEventListener('abort', abort);
    };
    const resume = () => {
      cleanup();
      recordDiagnostic('dataset-resumed-by-operator', datasetId);
      resolve();
    };
    const abort = () => {
      cleanup();
      reject(new DOMException('Snapshot transfer aborted while paused.', 'AbortError'));
    };
    if (signal.aborted) return abort();
    window.addEventListener('retailos:dev-snapshot-resume', resume, { once: true });
    signal.addEventListener('abort', abort, { once: true });
  });
}

function waitWithAbort(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => { cleanup(); resolve(); }, milliseconds);
    const abort = () => { window.clearTimeout(timer); cleanup(); reject(new DOMException('Snapshot transfer aborted during diagnostic delay.', 'AbortError')); };
    const cleanup = () => signal.removeEventListener('abort', abort);
    if (signal.aborted) return abort();
    signal.addEventListener('abort', abort, { once: true });
  });
}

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

export function startSnapshotReleaseRuntime(getAccessToken: AccessTokenProvider): {
  reconnect: () => void;
  stop: () => void;
} {
  let stopped = false;
  let socket: WebSocket | null = null;
  let connecting = false;
  let connectGeneration = 0;
  let reconnectAttempt = 0;
  let reconnectTimer: number | null = null;
  let stableConnectionTimer: number | null = null;
  let retryTimer: number | null = null;
  let retryCount = 0;
  let websocketProbeCompleted = false;
  let pendingRelease: SnapshotReleaseMessage | null = null;
  let cacheResetRequested = false;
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

  const scheduleReconnect = () => {
    if (stopped || !navigator.onLine || reconnectTimer !== null) return;
    const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * (2 ** reconnectAttempt));
    reconnectAttempt = Math.min(reconnectAttempt + 1, 6);
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      void connect();
    }, delay);
  };

  const applyRelease = async (release: SnapshotReleaseMessage) => {
    recordDiagnostic("release-processing", release.releaseId);
    const cached = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
    if (cached.length === SNAPSHOT_DATASET_IDS.length &&
        cached.every((dataset) => dataset.releaseId === release.releaseId)) {
      recordDiagnostic("cache-already-current", release.releaseId + " · " + cached.length + "/5 datasets");
      await markSnapshotTransfersCommitted(release.releaseId, SNAPSHOT_DATASET_IDS);
      return;
    }

    const token = await getAccessToken();
    if (cacheResetRequested) throw new DOMException("Snapshot cache reset requested.", "AbortError");
    if (!token) throw new Error("Không có phiên xác thực để tải snapshot.");

    recordDiagnostic("download-start", release.releaseId + " · 5 datasets");
    const controller = new AbortController();
    activeDownload = controller;
    try {
      const checkpoints = await getSnapshotTransferRecords(release.releaseId, SNAPSHOT_DATASET_IDS);
      const checkpointByDataset = new Map(checkpoints.map((checkpoint) => [checkpoint.datasetId, checkpoint]));

      // Persist the release's dataset work list in one transaction before network requests start.
      const pendingCheckpoints: SnapshotTransferRecord[] = [];
      for (const datasetId of SNAPSHOT_DATASET_IDS) {
        const metadata = release.datasets[datasetId];
        const existing = checkpointByDataset.get(datasetId);
        const matches = existing &&
          existing.snapshotDate === release.snapshotDate &&
          existing.expectedSha256 === metadata.sha256 &&
          existing.expectedRows === metadata.rows &&
          existing.expectedColumns === metadata.columns;
        if (!matches) {
          const pending: SnapshotTransferRecord = {
            moduleId: ("transfer:" + release.releaseId + ":" + datasetId) as SnapshotTransferRecord["moduleId"],
            recordType: "snapshot-transfer",
            releaseId: release.releaseId,
            datasetId,
            snapshotDate: release.snapshotDate,
            expectedSha256: metadata.sha256,
            expectedRows: metadata.rows,
            expectedColumns: metadata.columns,
            status: "pending",
            attempts: 0,
            updatedAt: new Date().toISOString(),
          };
          pendingCheckpoints.push(pending);
          checkpointByDataset.set(datasetId, pending);
        }
      }
      await putSnapshotTransferRecords(pendingCheckpoints);

      const transferResults = await Promise.allSettled(SNAPSHOT_DATASET_IDS.map(async (datasetId) => {
        const metadata = release.datasets[datasetId];
        const endpoint = new URL(
          "/v1/datasets/" + encodeURIComponent(release.releaseId) + "/" + encodeURIComponent(datasetId),
          DATA_API_BASE_URL,
        );
        const existing = checkpointByDataset.get(datasetId);
        let checkpoint: SnapshotTransferRecord = existing &&
          existing.snapshotDate === release.snapshotDate &&
          existing.expectedSha256 === metadata.sha256 &&
          existing.expectedRows === metadata.rows &&
          existing.expectedColumns === metadata.columns ? existing : {
          moduleId: ("transfer:" + release.releaseId + ":" + datasetId) as SnapshotTransferRecord["moduleId"],
          recordType: "snapshot-transfer",
          releaseId: release.releaseId,
          datasetId,
          snapshotDate: release.snapshotDate,
          expectedSha256: metadata.sha256,
          expectedRows: metadata.rows,
          expectedColumns: metadata.columns,
          status: "pending",
          attempts: 0,
          updatedAt: new Date().toISOString(),
        };

        const persist = async (next: Partial<SnapshotTransferRecord>) => {
          checkpoint = { ...checkpoint, ...next, updatedAt: new Date().toISOString() };
          await putSnapshotTransferRecord(checkpoint);
        };

        // A prior process may have completed the download but stopped before validation/commit.
        // Reuse its compressed bytes and repeat deterministic integrity/schema validation locally.
        if ((checkpoint.status === "downloaded" || checkpoint.status === "verified") &&
            checkpoint.bytes instanceof ArrayBuffer) {
          try {
            const data = await decodeDataset(datasetId, checkpoint.bytes, metadata);
            await persist({ status: "verified", lastError: undefined });
            recordDiagnostic("dataset-resumed", datasetId + " · " + (data.length - 1) + " rows");
            return [datasetId, data] as const;
          } catch (error) {
            await persist({ status: "failed", bytes: undefined,
              lastError: error instanceof Error ? error.message : "Staged dataset validation failed." });
          }
        }

        await persist({
          status: "downloading",
          attempts: checkpoint.attempts + 1,
          bytes: undefined,
          lastError: undefined,
        });

        try {
          const injectedFault = consumeSnapshotFault(datasetId);
          if (injectedFault === 'pause-before-download-once') await waitForDiagnosticResume(datasetId, controller.signal);
          if (injectedFault === 'delay-10s-once') {
            recordDiagnostic('dataset-artificial-delay-start', datasetId + ' · 10s');
            await waitWithAbort(10_000, controller.signal);
            recordDiagnostic('dataset-artificial-delay-end', datasetId);
          }
          if (controller.signal.aborted) throw new DOMException('Snapshot transfer aborted before request.', 'AbortError');
          if (injectedFault === 'http-503-once') {
            throw new Error('Fault Injection: simulated HTTP 503 for ' + datasetId + '.');
          }
          recordDiagnostic('dataset-fetch-start', datasetId + ' · GET ' + endpoint.pathname);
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
          if (responseSha && responseSha !== metadata.sha256) {
            throw new Error("Manifest và object checksum không khớp: " + datasetId + ".");
          }
          let compressed = await response.arrayBuffer();
          if (injectedFault === 'checksum-corrupt-once' && compressed.byteLength > 0) {
            compressed = compressed.slice(0);
            new Uint8Array(compressed)[0] ^= 0xff;
            recordDiagnostic('fault-injection-applied', 'checksum-corrupt-once · ' + datasetId);
          }
          // Persist at dataset boundary before decoding. A restart can reuse these bytes
          // and re-run checksum, decompression and schema validation without another GET.
          if (controller.signal.aborted) throw new DOMException('Snapshot transfer aborted before checkpoint.', 'AbortError');
          await persist({ status: "downloaded", bytes: compressed });
          recordDiagnostic('dataset-bytes-checkpointed', datasetId + ' · ' + compressed.byteLength + ' bytes persisted');
          if (injectedFault === 'pause-after-checkpoint-once') {
            await waitForDiagnosticResume(datasetId, controller.signal, 'dataset-paused-after-checkpoint');
          }
          const data = await decodeDataset(datasetId, compressed, metadata);
          if (controller.signal.aborted) throw new DOMException('Snapshot transfer aborted before verification checkpoint.', 'AbortError');
          await persist({ status: "verified", bytes: compressed, lastError: undefined });
          recordDiagnostic("dataset-verified", datasetId + " · " + (data.length - 1) + " rows · " + metadata.columns + " columns");
          return [datasetId, data] as const;
        } catch (error) {
          if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) throw error;
          recordDiagnostic('dataset-transfer-failed', datasetId + ' · ' + (error instanceof Error ? error.message : 'Unknown error'));
          await persist({
            status: "failed",
            bytes: undefined,
            lastError: error instanceof Error ? error.message : "Unknown dataset transfer error.",
          });
          throw error;
        }
      }));
      // Wait for every dataset task to settle before scheduling a retry. This lets
      // successful siblings finish their durable checkpoints and prevents overlap
      // between a retry batch and requests still running from the previous batch.
      const failedTransfer = transferResults.find((result): result is PromiseRejectedResult =>
        result.status === "rejected");
      if (failedTransfer) throw failedTransfer.reason;
      const entries = transferResults.map((result) => {
        if (result.status !== "fulfilled") throw new Error("Snapshot transfer did not settle.");
        return result.value;
      });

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
      await markSnapshotTransfersCommitted(release.releaseId, SNAPSHOT_DATASET_IDS);
      recordDiagnostic("transfer-journal-committed", release.releaseId + " · " + persisted.length + "/5 datasets");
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
          retryCount = 0;
        } catch (error) {
          if (stopped) break;
          if (cacheResetRequested) {
            cacheResetRequested = false;
            recordDiagnostic("release-restart-after-cache-reset", "Waiting for latest release from WebSocket.");
            continue;
          }
          recordDiagnostic("release-failed", error instanceof Error ? error.message : "Unknown error");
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
      // A release can arrive while an aborted/resetting release is still unwinding.
      // Its message handler cannot start a second processor while applyingRelease
      // is true, so drain the queued release once this processor relinquishes ownership.
      if (pendingRelease && retryTimer === null && !stopped) {
        queueMicrotask(() => { void processPendingRelease(); });
      }
    }
  };

  const connect = async () => {
    if (stopped || !navigator.onLine || connecting ||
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
        recordDiagnostic("websocket-disconnected", "code=" + event.code + " · clean=" + event.wasClean + (event.reason ? " · reason=" + event.reason : ""));
        scheduleReconnect();
      };
    } catch (error) {
      connecting = false;
      console.warn("[RetailOS Snapshot Runtime] WebSocket connection failed.", error);
      scheduleReconnect();
    }
  };

  const reconnect = () => {
    if (stopped) return;
    clearReconnectTimer();
    clearStableConnectionTimer();
    connectGeneration += 1;
    connecting = false;
    if (socket) {
      const previous = socket;
      socket = null;
      previous.onclose = null;
      previous.onerror = null;
      previous.onmessage = null;
      previous.onopen = null;
      try { previous.close(1000, "RetailOS session refresh"); } catch {}
    }
    void connect();
  };

  const handleSnapshotCacheReset = () => {
    if (stopped) return;
    cacheResetRequested = applyingRelease;
    clearRetryTimer();
    retryCount = 0;
    pendingRelease = null;
    activeDownload?.abort();
    recordDiagnostic("snapshot-cache-reset", "Reconnecting to rediscover the persisted latest release.");
    reconnect();
  };

  const handleOnline = () => reconnect();
  const handleVisibility = () => {
    if (document.visibilityState === "visible" &&
        (!socket || socket.readyState === WebSocket.CLOSED)) reconnect();
  };

  window.addEventListener("online", handleOnline);
  window.addEventListener("retailos:snapshot-cache-reset", handleSnapshotCacheReset);
  document.addEventListener("visibilitychange", handleVisibility);
  void connect();

  return {
    reconnect,
    stop: () => {
      stopped = true;
      clearReconnectTimer();
      clearStableConnectionTimer();
      clearRetryTimer();
      activeDownload?.abort();
      activeDownload = null;
      pendingRelease = null;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("retailos:snapshot-cache-reset", handleSnapshotCacheReset);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (socket) {
        const previous = socket;
        socket = null;
        previous.onclose = null;
        previous.onerror = null;
        previous.onmessage = null;
        previous.onopen = null;
        try { previous.close(1000, "RetailOS snapshot runtime stopped"); } catch {}
      }
    },
  };
}