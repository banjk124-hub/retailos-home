/**
 * STEP 7 — Publish the completed TỒN GIÁ snapshot to RetailOS Cloud.
 *
 * Call run_STEP7_PUBLISH_SNAPSHOT() only after STEP 4 and STEP 6 both succeed.
 * Required Script Properties:
 *   RETAILOS_DATA_WORKER_URL
 *   RETAILOS_DATA_PUBLISH_SECRET
 *
 * ID_TON_GIA3 is intentionally reused from the existing STEP 3 script.
 * This publisher does not modify any source sheet or ETL output.
 */
const R7_DATASETS = [
  { id: "ton-gia", sheet: "TỒN GIÁ", headers: ["NGUỒN", "GOLDCODE", "TÊN SẢN PHẨM", "BARCODE", "TỒN", "GIÁ BÁN", "NGÀY CẬP NHẬT", "THÔNG TIN", "ẢNH BARCODE", "BANNER", "GIÁ BÁN HIỂN THỊ"] },
  { id: "thay-doi-gia", sheet: "THAY ĐỔI GIÁ", headers: ["GOLDCODE", "BARCODE", "TÊN SẢN PHẨM", "GIÁ CŨ", "GIÁ MỚI", "NGÀY", "PRICE_TYPE", "SOURCE"] },
  { id: "thung-lo", sheet: "THÙNG,LÔ", headers: ["CG", "BARCODE", "TÊN", "GIÁ", "GIÁ BÁN HIỆN TẠI", "NGÀY CẬP NHẬT"] },
  { id: "date", sheet: "DATE", headers: ["GOLDCODE", "BARCODE", "TÊN SẢN PHẨM", "DATE", "SL", "NGÀY CẦN BÁO", "CẢNH BÁO"] },
  { id: "in-gia", sheet: "IN GIÁ", headers: ["STT", "BARCODE", "NGÀY", "ID"] }
];

function R7_toJsonValue(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, "Asia/Ho_Chi_Minh", "yyyy-MM-dd'T'HH:mm:ss");
  }
  return value === "" || value === undefined ? null : value;
}

function R7_sha256Hex(bytes) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
    .map(function (byte) {
      return (byte & 255).toString(16).padStart(2, "0");
    })
    .join("");
}

function R7_assertResponse(response, action) {
  const code = response.getResponseCode();
  const body = response.getContentText() || "";
  if (code < 200 || code >= 300) {
    throw new Error(action + " failed (HTTP " + code + "): " + body.slice(0, 500));
  }
  try {
    return body ? JSON.parse(body) : {};
  } catch (error) {
    throw new Error(action + " returned invalid JSON.");
  }
}

function R7_readDataset(spreadsheet, definition) {
  const sheet = spreadsheet.getSheetByName(definition.sheet);
  if (!sheet) throw new Error("Missing source sheet: " + definition.sheet);
  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  if (lastRow < 1 || lastColumn !== definition.headers.length) {
    throw new Error("Unexpected dimensions for source sheet: " + definition.sheet);
  }

  const values = sheet.getRange(1, 1, lastRow, lastColumn).getValues();
  const rows = values.map(function (row) {
    return row.map(R7_toJsonValue);
  });
  const actualHeaders = rows[0].map(function (value) { return String(value == null ? "" : value); });
  if (actualHeaders.join("\u001f") !== definition.headers.join("\u001f")) {
    throw new Error("Source header changed; publishing stopped for " + definition.sheet);
  }
  for (let index = 1; index < rows.length; index += 1) {
    if (rows[index].length !== definition.headers.length) {
      throw new Error("Source row width changed in " + definition.sheet + " at row " + (index + 1));
    }
  }

  const jsonText = JSON.stringify(rows);
  const gzipBlob = Utilities.gzip(Utilities.newBlob(jsonText, "application/json", definition.id + ".json"));
  const bytes = gzipBlob.getBytes();
  return {
    id: definition.id,
    rows: rows.length - 1,
    columns: definition.headers.length,
    sha256: R7_sha256Hex(bytes),
    bytes: bytes,
    byteLength: bytes.length
  };
}

function run_STEP7_PUBLISH_SNAPSHOT() {
  if (typeof ID_TON_GIA3 === "undefined" || !ID_TON_GIA3) {
    throw new Error("Existing ID_TON_GIA3 configuration is unavailable.");
  }
  const properties = PropertiesService.getScriptProperties();
  const workerUrl = String(properties.getProperty("RETAILOS_DATA_WORKER_URL") || "").trim().replace(/\/+$/, "");
  const publishSecret = String(properties.getProperty("RETAILOS_DATA_PUBLISH_SECRET") || "").trim();
  if (!workerUrl || !publishSecret) {
    throw new Error("Set RETAILOS_DATA_WORKER_URL and RETAILOS_DATA_PUBLISH_SECRET in Script Properties before publishing.");
  }

  const spreadsheet = SpreadsheetApp.openById(ID_TON_GIA3);
  const snapshotDate = Utilities.formatDate(new Date(), "Asia/Ho_Chi_Minh", "yyyy-MM-dd");
  const datasets = R7_DATASETS.map(function (definition) {
    return R7_readDataset(spreadsheet, definition);
  });

  const releaseSeed = snapshotDate + "|" + datasets.map(function (dataset) { return dataset.sha256; }).join("|");
  const releaseHash = R7_sha256Hex(Utilities.newBlob(releaseSeed, "text/plain").getBytes());
  const releaseId = snapshotDate.replace(/-/g, "") + "-" + releaseHash.slice(0, 16);
  const authorization = "Bearer " + publishSecret;

  datasets.forEach(function (dataset) {
    const response = UrlFetchApp.fetch(
      workerUrl + "/v1/publish/" + releaseId + "/" + dataset.id,
      {
        method: "post",
        contentType: "application/gzip",
        payload: dataset.bytes,
        headers: {
          Authorization: authorization,
          "X-Content-SHA256": dataset.sha256,
          "X-Row-Count": String(dataset.rows),
          "X-Column-Count": String(dataset.columns),
          "X-Snapshot-Date": snapshotDate
        },
        muteHttpExceptions: true
      }
    );
    R7_assertResponse(response, "Upload " + dataset.id);
  });

  const commitResponse = UrlFetchApp.fetch(
    workerUrl + "/v1/publish/" + releaseId + "/commit",
    {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({ releaseId: releaseId, snapshotDate: snapshotDate }),
      headers: { Authorization: authorization },
      muteHttpExceptions: true
    }
  );
  const result = R7_assertResponse(commitResponse, "Commit snapshot release");
  Logger.log("[STEP7] Published release " + releaseId + " with " + datasets.length + " datasets.");
  return result;
}