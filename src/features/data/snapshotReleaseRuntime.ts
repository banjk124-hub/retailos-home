import {
  commitSnapshotDatasets,
  dispatchSnapshotDatasetsUpdated,
  getCachedSnapshotDatasets,
  getSnapshotTransferRecords,
  markSnapshotTransfersCommitted,
  markSnapshotTransfersSuperseded,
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
const DATASET_REQUEST_TIMEOUT_MS = 45_000;
const RETRY_BASE_MS = 5_000;
const RETRY_MAX_MS = 60_000;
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

function isValidSnapshotDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isNewerRelease(candidate: SnapshotReleaseMessage, current: SnapshotReleaseMessage | null): boolean {
  if (!current) return true;
  if (candidate.releaseId === current.releaseId) return false;
  if (candidate.snapshotDate !== current.snapshotDate) return candidate.snapshotDate > current.snapshotDate;
  const candidatePublishedAt = Date.parse(candidate.publishedAt);
  const currentPublishedAt = Date.parse(current.publishedAt);
  if (Number.isFinite(candidatePublishedAt) && Number.isFinite(currentPublishedAt) &&
      candidatePublishedAt !== currentPublishedAt) return candidatePublishedAt > currentPublishedAt;
  return candidate.releaseId > current.releaseId;
}

function isReleaseMessage(value: unknown): value is SnapshotReleaseMessage {
  if (!value || typeof value !== "object") return false;
  const release = value as Partial<SnapshotReleaseMessage>;
  if (release.type !== "snapshot.release" || release.schemaVersion !== 1 ||
      typeof release.releaseId !== "string" || !/^\d{8}-[a-f0-9]{16}$/.test(release.releaseId) ||
      !isValidSnapshotDate(release.snapshotDate) ||
      typeof release.publishedAt !== "string" || !Number.isFinite(Date.parse(release.publishedAt)) ||
      !release.datasets || typeof release.datasets !== "object") return false;

  const manifestDatasetIds = Object.keys(release.datasets);
  if (manifestDatasetIds.length !== SNAPSHOT_DATASET_IDS.length ||
      SNAPSHOT_DATASET_IDS.some((datasetId) => !Object.prototype.hasOwnProperty.call(release.datasets, datasetId))) return false;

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
  let pendingRelease: SnapshotReleaseMessage | null = null;
  let latestKnownRelease: SnapshotReleaseMessage | null = null;
  let applyingRelease = false;
  let activeDownload: AbortController | null = null;

  const isCurrentRelease = (release: SnapshotReleaseMessage) => (
    !stopped && latestKnownRelease?.releaseId === release.releaseId &&
    pendingRelease?.releaseId !== release.releaseId
  );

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
    const controller = new AbortController();
    activeDownload = controller;
    const assertCurrent = () => {
      if (controller.signal.aborted || !isCurrentRelease(release)) {
        throw new DOMException("Snapshot candidate superseded before activation.", "AbortError");
      }
    };
    try {
      assertCurrent();
      const cached = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
      assertCurrent();
      const cachedById = new Map(cached.map((dataset) => [dataset.datasetId, dataset]));
      const cacheIsComplete = cached.length === SNAPSHOT_DATASET_IDS.length &&
        SNAPSHOT_DATASET_IDS.every((datasetId) => {
          const dataset = cachedById.get(datasetId);
          const expected = release.datasets[datasetId];
          return !!dataset && dataset.releaseId === release.releaseId &&
            dataset.snapshotDate === release.snapshotDate &&
            Array.isArray(dataset.data) && dataset.data.length === expected.rows + 1 &&
            dataset.data[0]?.length === expected.columns &&
            dataset.data[0]?.every((header: unknown, index: number) => header === DATASET_HEADERS[datasetId][index]) &&
            dataset.data.slice(1).every((row) => Array.isArray(row) && row.length === expected.columns);
        });
      if (cacheIsComplete) {
        const checkpoints = await getSnapshotTransferRecords(release.releaseId, SNAPSHOT_DATASET_IDS);
        const needsCommitRecovery = !SNAPSHOT_DATASET_IDS.every((datasetId) =>
          checkpoints.some((record) => record.datasetId === datasetId && record.status === "committed"));
        await markSnapshotTransfersCommitted(release.releaseId, SNAPSHOT_DATASET_IDS);
        if (needsCommitRecovery) {
          dispatchSnapshotDatasetsUpdated(release.releaseId, release.snapshotDate, SNAPSHOT_DATASET_IDS);
        }
        return;
      }

      const token = await getAccessToken();
      assertCurrent();
      if (!token) throw new Error("Không có phiên xác thực để tải snapshot.");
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

        const requestController = new AbortController();
        const abortForRelease = () => requestController.abort(controller.signal.reason);
        controller.signal.addEventListener("abort", abortForRelease, { once: true });
        const requestTimeout = window.setTimeout(() => {
          requestController.abort(new DOMException(
            "Dataset request timed out after " + DATASET_REQUEST_TIMEOUT_MS + " ms.",
            "TimeoutError",
          ));
        }, DATASET_REQUEST_TIMEOUT_MS);
        try {
          if (controller.signal.aborted) throw new DOMException('Snapshot transfer aborted before request.', 'AbortError');
          const response = await fetch(endpoint, {
            method: "GET",
            cache: "no-store",
            headers: {
              Accept: "application/gzip",
              Authorization: "Bearer " + token,
            },
            signal: requestController.signal,
          });
          if (!response.ok) throw new Error("Tải " + datasetId + " thất bại (HTTP " + response.status + ").");
          const responseSha = response.headers.get("x-dataset-sha256");
          if (responseSha && responseSha !== metadata.sha256) {
            throw new Error("Manifest và object checksum không khớp: " + datasetId + ".");
          }
          const compressed = await response.arrayBuffer();
          // Persist at dataset boundary before decoding. A restart can reuse these bytes
          // and re-run checksum, decompression and schema validation without another GET.
          if (controller.signal.aborted) throw new DOMException('Snapshot transfer aborted before checkpoint.', 'AbortError');
          await persist({ status: "downloaded", bytes: compressed });
          const data = await decodeDataset(datasetId, compressed, metadata);
          if (controller.signal.aborted) throw new DOMException('Snapshot transfer aborted before verification checkpoint.', 'AbortError');
          await persist({ status: "verified", bytes: compressed, lastError: undefined });
          return [datasetId, data] as const;
        } catch (error) {
          if (controller.signal.aborted) throw controller.signal.reason ?? error;
          if (requestController.signal.aborted && requestController.signal.reason?.name === "TimeoutError") {
            const timeoutError = new Error("Tải " + datasetId + " quá thời gian cho phép.");
            await persist({ status: "failed", bytes: undefined, lastError: timeoutError.message });
            throw timeoutError;
          }
          if (error instanceof DOMException && error.name === 'AbortError') throw error;
          await persist({
            status: "failed",
            bytes: undefined,
            lastError: error instanceof Error ? error.message : "Unknown dataset transfer error.",
          });
          throw error;
        } finally {
          window.clearTimeout(requestTimeout);
          controller.signal.removeEventListener("abort", abortForRelease);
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

      assertCurrent();
      const datasets = Object.fromEntries(entries) as Record<SnapshotDatasetId, unknown[][]>;
      await commitSnapshotDatasets(release.releaseId, release.snapshotDate, datasets, {
        emitEvent: false,
        signal: controller.signal,
        publishedAt: release.publishedAt,
        verifyReadBack: (persisted) => {
          const persistedById = new Map(persisted.map((dataset) => [dataset.datasetId, dataset]));
          const verified = persisted.length === SNAPSHOT_DATASET_IDS.length &&
            SNAPSHOT_DATASET_IDS.every((datasetId) => {
              const dataset = persistedById.get(datasetId);
              const expected = release.datasets[datasetId];
              const headers = DATASET_HEADERS[datasetId];
              return !!dataset &&
                dataset.datasetId === datasetId &&
                dataset.releaseId === release.releaseId &&
                dataset.snapshotDate === release.snapshotDate &&
                dataset.publishedAt === release.publishedAt &&
                Array.isArray(dataset.data) &&
                dataset.data.length === expected.rows + 1 &&
                dataset.data[0]?.length === expected.columns &&
                dataset.data[0]?.every((header: unknown, index: number) => header === headers[index]) &&
                dataset.data.slice(1).every((row) => Array.isArray(row) && row.length === expected.columns);
            });
          if (!verified) {
            throw new Error("IndexedDB transaction read-back verification failed; previous Shared Cache retained.");
          }
        },
      });
      // Once the IndexedDB transaction completes, the release is committed. Do not
      // suppress journal reconciliation or its event if a newer signal arrives now.
      await markSnapshotTransfersCommitted(release.releaseId, SNAPSHOT_DATASET_IDS);
      dispatchSnapshotDatasetsUpdated(release.releaseId, release.snapshotDate, SNAPSHOT_DATASET_IDS);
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
          console.warn("[RetailOS Snapshot Runtime] Snapshot update retained the previous cache.", error);
          const queuedRelease = pendingRelease as SnapshotReleaseMessage | null;
          if (queuedRelease && queuedRelease.releaseId !== release.releaseId) {
            retryCount = 0;
            try {
              await markSnapshotTransfersSuperseded(release.releaseId, SNAPSHOT_DATASET_IDS);
            } catch (cleanupError) {
              console.warn("[RetailOS Snapshot Runtime] Could not clear superseded transfer staging.", cleanupError);
            }
            continue;
          }
          if (error instanceof Error && error.name === "SupersededSnapshotError") {
            retryCount = 0;
            try {
              await markSnapshotTransfersSuperseded(release.releaseId, SNAPSHOT_DATASET_IDS);
            } catch (cleanupError) {
              console.warn("[RetailOS Snapshot Runtime] Could not clear superseded transfer staging.", cleanupError);
            }
            break;
          }
          retryCount = Math.min(retryCount + 1, 6);
          if (!pendingRelease) pendingRelease = release;
          clearRetryTimer();
          if (navigator.onLine) {
            const retryDelay = Math.min(RETRY_MAX_MS, RETRY_BASE_MS * (2 ** (retryCount - 1)));
            retryTimer = window.setTimeout(() => {
              retryTimer = null;
              void processPendingRelease();
            }, retryDelay);
          }
          // Keep the release pending indefinitely with capped backoff. A transient
          // outage must not require an app restart to become eligible for recovery.
          break;
        }
      }
    } finally {
      applyingRelease = false;
      // Drain any release that arrived while the current processor was active.
      if (pendingRelease && retryTimer === null && !stopped) {
        queueMicrotask(() => { void processPendingRelease(); });
      }
    }
  };

  const connect = async () => {
    if (stopped || !navigator.onLine || connecting ||
        (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING))) return;
    connecting = true;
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

    const endpoint = new URL("/ws", DATA_API_BASE_URL);
    endpoint.protocol = endpoint.protocol === "https:" ? "wss:" : "ws:";
    try {
      const nextSocket = new WebSocket(endpoint, [APP_PROTOCOL, "bearer." + token]);
      socket = nextSocket;
      nextSocket.onopen = () => {
        if (socket !== nextSocket) return;
        connecting = false;
        clearStableConnectionTimer();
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
          if (!isNewerRelease(message, latestKnownRelease)) return;
          latestKnownRelease = message;
          if (activeDownload && !activeDownload.signal.aborted) {
            activeDownload.abort(new DOMException("A newer Snapshot release was received.", "AbortError"));
          }
          pendingRelease = message;
          retryCount = 0;
          clearRetryTimer();
          void processPendingRelease();
        } catch (error) {
          console.warn("[RetailOS Snapshot Runtime] Ignored an invalid release signal.", error);
        }
      };
      nextSocket.onerror = () => {
        if (socket !== nextSocket) return;
        // Let the browser deliver the authoritative close event; do not force a second close.
      };
      nextSocket.onclose = (event) => {
        if (socket !== nextSocket) return;
        socket = null;
        connecting = false;
        clearStableConnectionTimer();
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
  const handleOnline = () => {
    reconnect();
    if (pendingRelease && !applyingRelease) {
      clearRetryTimer();
      void processPendingRelease();
    }
  };
  const handleVisibility = () => {
    if (document.visibilityState === "visible" &&
        (!socket || socket.readyState === WebSocket.CLOSED)) reconnect();
  };

  window.addEventListener("online", handleOnline);
  document.addEventListener("visibilitychange", handleVisibility);
  void connect();

  return {
    reconnect,
    stop: () => {
      stopped = true;
      clearReconnectTimer();
      clearStableConnectionTimer();
      clearRetryTimer();
      activeDownload?.abort(new DOMException("Snapshot runtime stopped.", "AbortError"));
      activeDownload = null;
      pendingRelease = null;
      latestKnownRelease = null;
      window.removeEventListener("online", handleOnline);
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