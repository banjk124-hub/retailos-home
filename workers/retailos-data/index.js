const APP_PROTOCOL = "retailos-snapshot-v1";
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_ORIGINS = new Set([
  "https://banjk124-hub.github.io",
  "https://retailos-home-eah.pages.dev",
  "http://localhost:5173"
]);

export const DATASET_HEADERS = Object.freeze({
  "ton-gia": ["NGUỒN", "GOLDCODE", "TÊN SẢN PHẨM", "BARCODE", "TỒN", "GIÁ BÁN", "NGÀY CẬP NHẬT", "THÔNG TIN", "ẢNH BARCODE", "BANNER", "GIÁ BÁN HIỂN THỊ"],
  "thay-doi-gia": ["GOLDCODE", "BARCODE", "TÊN SẢN PHẨM", "GIÁ CŨ", "GIÁ MỚI", "NGÀY", "PRICE_TYPE", "SOURCE"],
  "thung-lo": ["CG", "BARCODE", "TÊN", "GIÁ", "GIÁ BÁN HIỆN TẠI", "NGÀY CẬP NHẬT"],
  "date": ["GOLDCODE", "BARCODE", "TÊN SẢN PHẨM", "DATE", "SL", "NGÀY CẦN BÁO", "CẢNH BÁO"],
  "in-gia": ["STT", "BARCODE", "NGÀY", "ID"]
});
export const DATASET_IDS = Object.freeze(Object.keys(DATASET_HEADERS));

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(body, status, headers) {
  const outputHeaders = new Headers(headers || {});
  outputHeaders.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status: status || 200, headers: outputHeaders });
}

function corsHeaders(origin) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Content-SHA256, X-Row-Count, X-Column-Count, X-Snapshot-Date",
    "Access-Control-Max-Age": "86400",
    "Access-Control-Expose-Headers": "X-Dataset-Sha256, X-Dataset-Rows, X-Dataset-Columns, X-Release-Id, ETag",
    "Vary": "Origin"
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

export function assertAllowedOrigin(request) {
  const origin = request.headers.get("Origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) throw new HttpError(403, "Origin is not allowed.");
}

function isValidReleaseId(value) {
  return typeof value === "string" && /^\d{8}-[a-f0-9]{16}$/.test(value);
}

function isValidSnapshotDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isDatasetId(value) {
  return DATASET_IDS.includes(value);
}

export function getDatasetObjectKey(releaseId, datasetId) {
  if (!isValidReleaseId(releaseId) || !isDatasetId(datasetId)) {
    throw new Error("Invalid release or dataset identifier.");
  }
  return "releases/" + releaseId + "/" + datasetId + ".json.gz";
}

export function validateDatasetRows(datasetId, value) {
  const expectedHeaders = DATASET_HEADERS[datasetId];
  if (!expectedHeaders || !Array.isArray(value) || value.length < 1 || !Array.isArray(value[0])) {
    throw new Error("Dataset payload is not a valid array-of-arrays.");
  }
  if (value[0].length !== expectedHeaders.length ||
      value[0].some((header, index) => header !== expectedHeaders[index])) {
    throw new Error("Dataset header does not match the approved source sheet: " + datasetId);
  }
  for (let index = 1; index < value.length; index += 1) {
    if (!Array.isArray(value[index]) || value[index].length !== expectedHeaders.length) {
      throw new Error("Dataset row width is inconsistent: " + datasetId + " row " + (index + 1));
    }
  }
  return { rows: value.length - 1, columns: expectedHeaders.length };
}

async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}

function assertPublisher(request, env) {
  if (!env.PUBLISH_SECRET) throw new HttpError(503, "Snapshot publishing is not configured.");
  const supplied = request.headers.get("Authorization") || "";
  if (!constantTimeEqual(supplied, "Bearer " + env.PUBLISH_SECRET)) {
    throw new HttpError(401, "Publisher authorization failed.");
  }
}

async function assertEmployee(request, env, bearerToken) {
  const token = bearerToken || ((request.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/) || [])[1];
  if (!token) throw new HttpError(401, "Authentication is required.");
  if (!env.AUTH_SERVICE || typeof env.AUTH_SERVICE.fetch !== "function") {
    throw new HttpError(503, "Authentication service binding is not configured.");
  }
  let response;
  try {
    response = await env.AUTH_SERVICE.fetch(new Request("https://retailos-auth.internal/auth/me", {
      method: "GET",
      headers: { Authorization: "Bearer " + token, Accept: "application/json" }
    }));
  } catch {
    throw new HttpError(503, "Authentication service binding is unavailable.");
  }
  if (response.status === 401 || response.status === 403) throw new HttpError(401, "Employee session is not valid.");
  if (!response.ok) throw new HttpError(503, "Could not verify the employee session. Auth upstream HTTP " + response.status + ".");
}

async function handleDatasetUpload(request, env, releaseId, datasetId) {
  assertPublisher(request, env);
  if (!isValidReleaseId(releaseId) || !isDatasetId(datasetId)) throw new HttpError(400, "Invalid release or dataset identifier.");
  const snapshotDate = request.headers.get("X-Snapshot-Date") || "";
  const expectedSha = (request.headers.get("X-Content-SHA256") || "").toLowerCase();
  const rowsHeader = request.headers.get("X-Row-Count");
  const columnsHeader = request.headers.get("X-Column-Count");
  const expectedRows = rowsHeader === null ? NaN : Number(rowsHeader);
  const expectedColumns = columnsHeader === null ? NaN : Number(columnsHeader);
  if (!isValidSnapshotDate(snapshotDate) || !/^[a-f0-9]{64}$/.test(expectedSha) ||
      rowsHeader === null || columnsHeader === null ||
      !Number.isInteger(expectedRows) || expectedRows < 0 ||
      !Number.isInteger(expectedColumns) || expectedColumns < 1) {
    throw new HttpError(400, "Snapshot dataset metadata is incomplete or invalid.");
  }

  if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/gzip")) {
    throw new HttpError(415, "Snapshot dataset must be uploaded as gzip.");
  }
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength < 1 || bytes.byteLength > MAX_UPLOAD_BYTES) throw new HttpError(413, "Snapshot dataset size is outside the allowed range.");
  const actualSha = await sha256Hex(bytes);
  if (actualSha !== expectedSha) throw new HttpError(422, "Compressed dataset checksum does not match.");

  // Keep Worker CPU usage low: the Apps Script publisher validates source headers and row widths,
  // while each client validates the decompressed payload before its atomic cache commit.
  const expectedDatasetColumns = DATASET_HEADERS[datasetId].length;
  if (expectedColumns !== expectedDatasetColumns) {
    throw new HttpError(422, "Snapshot column count does not match the approved source sheet.");
  }
  const dimensions = { rows: expectedRows, columns: expectedColumns };

  const key = getDatasetObjectKey(releaseId, datasetId);
  const existing = await env.SNAPSHOTS.head(key);
  if (existing) {
    if (existing.customMetadata &&
        existing.customMetadata.sha256 === actualSha &&
        existing.customMetadata.snapshotDate === snapshotDate &&
        Number(existing.customMetadata.rows) === dimensions.rows &&
        Number(existing.customMetadata.columns) === dimensions.columns) {
      return json({ ok: true, releaseId, datasetId, unchanged: true, rows: dimensions.rows, columns: dimensions.columns }, 200);
    }
    throw new HttpError(409, "This immutable release object already exists with different content.");
  }

  await env.SNAPSHOTS.put(key, bytes, {
    httpMetadata: {
      contentType: "application/gzip",
      cacheControl: "private, max-age=31536000, immutable"
    },
    customMetadata: {
      releaseId,
      datasetId,
      snapshotDate,
      sha256: actualSha,
      rows: String(dimensions.rows),
      columns: String(dimensions.columns)
    }
  });
  return json({ ok: true, releaseId, datasetId, rows: dimensions.rows, columns: dimensions.columns, bytes: bytes.byteLength }, 201);
}

async function commitRelease(request, env, releaseId) {
  assertPublisher(request, env);
  if (!isValidReleaseId(releaseId)) throw new HttpError(400, "Invalid release identifier.");
  let payload;
  try {
    payload = await request.json();
  } catch {
    throw new HttpError(400, "Commit payload must be JSON.");
  }
  if (!payload || payload.releaseId !== releaseId || !isValidSnapshotDate(payload.snapshotDate)) {
    throw new HttpError(400, "Commit release metadata is invalid.");
  }

  const datasets = {};
  for (const datasetId of DATASET_IDS) {
    const key = getDatasetObjectKey(releaseId, datasetId);
    const object = await env.SNAPSHOTS.head(key);
    if (!object || !object.customMetadata || object.customMetadata.releaseId !== releaseId ||
        object.customMetadata.datasetId !== datasetId ||
        object.customMetadata.snapshotDate !== payload.snapshotDate) {
      throw new HttpError(409, "Release is incomplete; missing or invalid dataset: " + datasetId);
    }
    datasets[datasetId] = {
      key,
      rows: Number(object.customMetadata.rows),
      columns: Number(object.customMetadata.columns),
      sha256: object.customMetadata.sha256,
      bytes: object.size
    };
  }

  const manifest = {
    type: "snapshot.release",
    schemaVersion: 1,
    releaseId,
    snapshotDate: payload.snapshotDate,
    publishedAt: new Date().toISOString(),
    datasets
  };
  const manifestKey = "releases/" + releaseId + "/manifest.json";
  await env.SNAPSHOTS.put(manifestKey, JSON.stringify(manifest), {
    httpMetadata: {
      contentType: "application/json; charset=utf-8",
      cacheControl: "private, max-age=31536000, immutable"
    }
  });

  const hubId = env.SNAPSHOT_HUB.idFromName("retailos-snapshot");
  const hubResponse = await env.SNAPSHOT_HUB.get(hubId).fetch("https://snapshot-hub/release", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(manifest)
  });
  if (!hubResponse.ok) throw new HttpError(503, "Release was stored but the live signal could not be published; retry the same commit.");
  return json({ ok: true, releaseId, snapshotDate: payload.snapshotDate, datasets, notified: true }, 200);
}

async function serveLatestRelease(request, env, headers) {
  const token = extractBearerToken(request.headers.get("Authorization") || "");
  await assertEmployee(request, env, token);
  const hubId = env.SNAPSHOT_HUB.idFromName("retailos-snapshot");
  const response = await env.SNAPSHOT_HUB.get(hubId).fetch("https://snapshot-hub/latest");
  if (!response.ok) throw new HttpError(503, "Latest Snapshot discovery is unavailable.");
  const payload = await response.json();
  return json(payload, 200, headers);
}

async function serveDataset(request, env, releaseId, datasetId, headers) {
  await assertEmployee(request, env);
  if (!isValidReleaseId(releaseId) || !isDatasetId(datasetId)) throw new HttpError(400, "Invalid release or dataset identifier.");
  const key = getDatasetObjectKey(releaseId, datasetId);
  const object = await env.SNAPSHOTS.get(key);
  if (!object) throw new HttpError(404, "Snapshot dataset was not found.");
  const metadata = object.customMetadata || {};
  const outputHeaders = new Headers(headers);
  outputHeaders.set("Content-Type", "application/gzip");
  outputHeaders.set("Cache-Control", "private, max-age=31536000, immutable");
  outputHeaders.set("ETag", object.httpEtag || object.etag);
  outputHeaders.set("X-Dataset-Sha256", metadata.sha256 || "");
  outputHeaders.set("X-Dataset-Rows", metadata.rows || "");
  outputHeaders.set("X-Dataset-Columns", metadata.columns || "");
  outputHeaders.set("X-Release-Id", releaseId);
  return new Response(object.body, { status: 200, headers: outputHeaders });
}

export function extractBearerToken(authorization) {
  const match = typeof authorization === "string" ? authorization.match(/^Bearer\s+(.+)$/i) : null;
  return match ? match[1].trim() : "";
}

async function diagnoseWebSocket(request, env) {
  assertAllowedOrigin(request);
  const token = extractBearerToken(request.headers.get("Authorization") || "");
  if (!token) throw new HttpError(401, "Authentication is required.");
  await assertEmployee(request, env, token);
  const hubId = env.SNAPSHOT_HUB.idFromName("retailos-snapshot");
  const hubResponse = await env.SNAPSHOT_HUB.get(hubId).fetch("https://snapshot-hub/health");
  if (!hubResponse.ok) throw new HttpError(503, "Snapshot hub health check failed (HTTP " + hubResponse.status + ").");
  return json({ ok: true, originAllowed: true, employeeAuth: "verified", snapshotHub: "reachable" }, 200, corsHeaders(request.headers.get("Origin") || ""));
}

async function handleWebSocket(request, env) {
  assertAllowedOrigin(request);
  const offered = (request.headers.get("Sec-WebSocket-Protocol") || "").split(",").map((item) => item.trim()).filter(Boolean);
  const tokenProtocol = offered.find((item) => item.startsWith("bearer."));
  if (!offered.includes(APP_PROTOCOL) || !tokenProtocol) throw new HttpError(401, "Authenticated WebSocket subprotocol is required.");
  const token = tokenProtocol.slice("bearer.".length);
  await assertEmployee(request, env, token);

  const hubId = env.SNAPSHOT_HUB.idFromName("retailos-snapshot");
  return env.SNAPSHOT_HUB.get(hubId).fetch(request);
}

export class SnapshotHub {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "snapshot-hub" }, 200);
    }
    if (url.pathname === "/latest" && request.method === "GET") {
      const latest = await this.state.storage.get("latestRelease");
      return json({ release: latest || null }, 200);
    }
    if (url.pathname === "/ws" && (request.headers.get("Upgrade") || "").toLowerCase() === "websocket") {
      const origin = request.headers.get("Origin");
      const offered = (request.headers.get("Sec-WebSocket-Protocol") || "").split(",").map((item) => item.trim()).filter(Boolean);
      if (!offered.includes(APP_PROTOCOL) || !offered.some((item) => item.startsWith("bearer."))) {
        return new Response("Unauthorized", { status: 401 });
      }
      if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response("Origin is not allowed.", { status: 403 });
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.state.acceptWebSocket(server);
      const latest = await this.state.storage.get("latestRelease");
      if (latest) server.send(JSON.stringify(latest));
      return new Response(null, {
        status: 101,
        webSocket: client,
        headers: { "Sec-WebSocket-Protocol": APP_PROTOCOL }
      });
    }

    if (url.pathname === "/release" && request.method === "POST") {
      const release = await request.json();
      if (!release || release.type !== "snapshot.release" || !isValidReleaseId(release.releaseId) || !isValidSnapshotDate(release.snapshotDate)) {
        return json({ error: "Invalid release signal." }, 400);
      }
      const latest = await this.state.storage.get("latestRelease");
      if (latest && release.snapshotDate < latest.snapshotDate) {
        return json({ error: "An older snapshot cannot replace the current release." }, 409);
      }
      if (latest && release.snapshotDate === latest.snapshotDate &&
          release.publishedAt <= latest.publishedAt && release.releaseId !== latest.releaseId) {
        return json({ error: "A stale release cannot replace the current release." }, 409);
      }
      await this.state.storage.put("latestRelease", release);
      const message = JSON.stringify(release);
      for (const socket of this.state.getWebSockets()) {
        try {
          socket.send(message);
        } catch {
          try { socket.close(1011, "Snapshot signal failed"); } catch {}
        }
      }
      return json({ ok: true, releaseId: release.releaseId }, 200);
    }
    return new Response("Not found", { status: 404 });
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin);
    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }

    // Return deterministic client errors directly before async auth/DO work.
    // This avoids relying on exception translation for expected unauthenticated probes.
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin is not allowed." }, 403, cors);
    }

    try {
      const url = new URL(request.url);
      const parts = url.pathname.split("/").filter(Boolean);

      if (url.pathname === "/v1/health" && request.method === "GET") {
        return json({ ok: true, service: "retailos-data-dev" }, 200, cors);
      }
      if (url.pathname === "/v1/latest" && request.method === "GET") {
        return await serveLatestRelease(request, env, cors);
      }
      if (url.pathname === "/v1/ws-check" && request.method === "GET") {
        if (!extractBearerToken(request.headers.get("Authorization") || "")) {
          return json({ error: "Authentication is required." }, 401, cors);
        }
        return await diagnoseWebSocket(request, env);
      }
      if (url.pathname === "/ws" && request.method === "GET") {
        const offered = (request.headers.get("Sec-WebSocket-Protocol") || "")
          .split(",").map((item) => item.trim()).filter(Boolean);
        if (!offered.includes(APP_PROTOCOL) || !offered.some((item) => item.startsWith("bearer."))) {
          return json({ error: "Authenticated WebSocket subprotocol is required." }, 401, cors);
        }
        return await handleWebSocket(request, env);
      }
      if (parts.length === 4 && parts[0] === "v1" && parts[1] === "datasets" && request.method === "GET") {
        return serveDataset(request, env, parts[2], parts[3], cors);
      }
      if (parts.length === 4 && parts[0] === "v1" && parts[1] === "publish" && parts[3] !== "commit" && request.method === "POST") {
        return handleDatasetUpload(request, env, parts[2], parts[3]);
      }
      if (parts.length === 4 && parts[0] === "v1" && parts[1] === "publish" && parts[3] === "commit" && request.method === "POST") {
        return commitRelease(request, env, parts[2]);
      }
      return json({ error: "Not found." }, 404, cors);
    } catch (error) {
      const status = Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599
        ? error.status
        : 500;
      const message = typeof error?.message === "string" && error.message
        ? error.message
        : "Unexpected data service error.";
      console.error("[retailos-data] request failed", {
        path: new URL(request.url).pathname,
        status,
        message
      });
      return json({ error: message }, status, cors);
    }
  }
};