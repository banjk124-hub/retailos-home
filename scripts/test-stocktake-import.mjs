import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const parser = readFileSync("src/features/stocktake-import/services/stocktakeImportParser.ts", "utf8");
const component = readFileSync("src/features/stocktake-import/components/StocktakeImportModule.tsx", "utf8");
const presentation = readFileSync("src/features/stocktake-import/components/StocktakeImportPresentation.tsx", "utf8");
const combined = component + "\n" + presentation;
const store = readFileSync("src/features/stocktake-import/services/stocktakeImportStore.ts", "utf8");
const sessionService = readFileSync("src/features/stocktake-import/services/stocktakeImportSession.ts", "utf8");
const registry = readFileSync("src/features/home/moduleRegistry.ts", "utf8");
const workflowIdentity = readFileSync("src/shared/domain/retailModule.ts", "utf8");
const snapshotService = readFileSync("src/features/data/moduleDataService.ts", "utf8");
const styles = readFileSync("src/features/stocktake-import/components/stocktake-import.css", "utf8");

function extractFunction(name, nextName) {
  const start = parser.indexOf("function " + name + "(");
  const candidates = [
    parser.indexOf("\nfunction " + nextName + "(", start),
    parser.indexOf("\nexport function " + nextName + "(", start),
    parser.indexOf("\nexport async function " + nextName + "(", start),
  ].filter((index) => index >= 0);
  const end = candidates.length ? Math.min(...candidates) : -1;
  assert.notEqual(start, -1, "Missing function " + name);
  assert.notEqual(end, -1, "Missing next function " + nextName);
  return parser.slice(start, end).replace(/^export\s+/gm, "");
}

const runtimeSource =
  "const BARCODE_HEADERS = ['BARCODE','BAR CODE','PRODUCT BARCODE','EAN','EAN13','EAN8','UPC','GTIN','MA BARCODE'];" +
  "const CODE_HEADERS = ['CODE','ITEM CODE','PRODUCT CODE','MATERIAL CODE'];" +
  "const GOLD_CODE_HEADERS = ['GOLDCODE','GOLD CODE','GOLD_CODE','GOLD PRODUCT CODE'];" +
  "const TILL_CODE_HEADERS = ['TILLCODE','TILL CODE','TILL_CODE'];const PRODUCT_NAME_HEADERS = ['TEN SAN PHAM','SAN PHAM','PRODUCT NAME','ITEM NAME','DESCRIPTION','TEN HANG','TEN'];" +
  "const FALLBACK_BARCODE_HEADERS = ['MA VACH','MA VACH HANG'];" +
  "const QUANTITY_HEADERS = ['SO LUONG','QUANTITY','QTY','SL','SO LUONG KIEM KE','SO LUONG THUC TE','KET QUA THUC TE','KET QUA KIEM KE','THUC TE','ACTUAL QTY','ACTUAL QUANTITY','COUNTED QTY','COUNTED QUANTITY','COUNTED','COUNT','RESULT','KET QUA','ACTUAL','WEIGHT','NET WEIGHT','MASS','KHOI LUONG','TRONG LUONG','SO CAN','KL','THUC DEM'];" +
  "const LOCATION_QUANTITY_HEADERS = ['TONG','QUAY','KHO'];" +
  "const ZONE_HEADERS = ['VUNG','ZONE','MA VUNG','ZONE CODE','KHU VUC'];" +
  extractFunction("normalizeHeader", "decodeCell") +
  extractFunction("matchesHeader", "findHeaders") +
  extractFunction("findHeaders", "expandDecimal") +
  extractFunction("expandDecimal", "incrementDigits") +
  extractFunction("incrementDigits", "roundDecimal") +
  extractFunction("roundDecimal", "generalPrecision") +
  extractFunction("generalPrecision", "numberFormatPrecision") +
  extractFunction("numberFormatPrecision", "formatExcelNumber") +
  extractFunction("formatExcelNumber", "shiftDecimal") +
  extractFunction("shiftDecimal", "parseTextQuantity") +
  extractFunction("parseTextQuantity", "parseQuantityCell") +
  extractFunction("parseQuantityCell", "formatBarcode") +
  extractFunction("formatBarcode", "resolveBarcode") +
  extractFunction("resolveBarcode", "resolveZoneCode") +
  extractFunction("resolveZoneCode", "buildStocktakeOutput") +
  extractFunction("buildStocktakeOutput", "safeFilePart") +
  extractFunction("safeFilePart", "buildZoneFileName") +
  extractFunction("buildZoneFileName", "rowIssues") +
  extractFunction("rowIssues", "partitionRowsByQuantity") +
  extractFunction("partitionRowsByQuantity", "parseStocktakeWorkbook") +
  "return { normalizeHeader, matchesHeader, findHeaders, resolveQuantityCell, addDecimalStrings, expandDecimal, roundDecimal, generalPrecision, numberFormatPrecision, formatExcelNumber, parseTextQuantity, parseQuantityCell, formatBarcode, resolveBarcode, resolveZoneCode, buildStocktakeOutput, buildZoneFileName, rowIssues, partitionRowsByQuantity };";
const runtime = new Function(ts.transpile(runtimeSource, { target: ts.ScriptTarget.ES2022 }))();

const sessionModule = { exports: {} };
const sessionCode = ts.transpile(sessionService, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.CommonJS,
});
new Function("require", "exports", "module", sessionCode)(
  () => ({ buildStocktakeOutput: runtime.buildStocktakeOutput, buildZoneFileName: runtime.buildZoneFileName }),
  sessionModule.exports,
  sessionModule,
);
const sessionRuntime = sessionModule.exports;
assert.equal(sessionRuntime.countUniqueProductCodes([
  { barcode: '8936001' }, { barcode: '8936001' }, { barcode: ' gold-02 ' }, { barcode: 'GOLD-02' }, { barcode: '' },
]), 2, 'Unique product counts are normalized, cross-zone-safe and ignore blank codes.');


assert.equal(runtime.normalizeHeader("SỐ LƯỢNG THỰC TẾ"), "SO LUONG THUC TE");
assert.equal(runtime.normalizeHeader("MÃ VẠCH"), "MA VACH");

// Exact decimal formatting follows Excel's displayed precision, not the raw IEEE-like XML token.
assert.equal(runtime.formatExcelNumber("19.236000000000001", "General"), "19.236");
assert.equal(runtime.formatExcelNumber("19.236000000000001", "#,##0.000"), "19.236");
assert.equal(runtime.formatExcelNumber("19.236000000000001", "0.00"), "19.24");
assert.equal(runtime.formatExcelNumber("19.236000000000001", "0.000"), "19.236");
assert.equal(runtime.formatExcelNumber("0.125", "0.0%"), "12.5%");
assert.equal(runtime.formatExcelNumber("0.125", "0.00%"), "12.50%");
assert.equal(runtime.formatExcelNumber("1e-3", "0.000"), "0.001");
assert.equal(runtime.parseTextQuantity("19,236"), "19.236");
assert.equal(runtime.parseTextQuantity("1.250"), "1.250");
assert.throws(() => runtime.parseTextQuantity("1,234.56"), /mơ hồ/);

// Multiple tables in one sheet can use different column positions and aliases.
const table1 = new Map([
  [1, { value: "GOLDCODE", type: "s", styleIndex: 0 }],
  [2, { value: "TÊN SẢN PHẨM", type: "s", styleIndex: 0 }],
  [3, { value: "KẾT QUẢ THỰC TẾ (KG)", type: "s", styleIndex: 0 }],
  [5, { value: "VÙNG", type: "s", styleIndex: 0 }],
]);
const table2 = new Map([
  [2, { value: "BARCODE", type: "s", styleIndex: 0 }],
  [4, { value: "SỐ LƯỢNG", type: "s", styleIndex: 0 }],
  [6, { value: "VÙNG", type: "s", styleIndex: 0 }],
]);
const scanned = runtime.findHeaders(new Map([[4, table1], [16, table2]]));
assert.equal(scanned.mappings.length, 2);
assert.deepEqual(scanned.mappings[0], {
  rowNumber: 4, quantityColumn: 3, goldCodeColumn: 1, productNameColumn: 2, barcodeHeader: "GOLDCODE", zoneColumn: 5,
});
assert.deepEqual(scanned.mappings[1], {
  rowNumber: 16, quantityColumn: 4, barcodeColumn: 2, barcodeHeader: "BARCODE", zoneColumn: 6,
});
assert.equal(scanned.unsupportedRows.length, 0);

// Fresh Food workbook: CODE + BARCODE + DESCRIPTION and KHO / QUẦY / TỔNG.
// A populated TỔNG is authoritative; a blank TỔNG falls back to KHO + QUẦY without floating-point arithmetic.
const cell = (value, type = "s", styleIndex = 0) => ({ value, type, styleIndex });
const freshFoodHeader = new Map([
  [0, cell("STT")], [1, cell("CODE")], [2, cell("BARCODE")], [3, cell("DESCRIPTION")],
  [4, cell("ĐƠN VỊ")], [5, cell("KHO")], [6, cell("QUẦY")], [7, cell("TỔNG")],
]);
const freshFoodData = new Map([
  [0, cell("1", "n")], [1, cell("02043921")], [2, cell("2632269")],
  [3, cell("BACH TUOC DONG LANH 400G")], [4, cell("SỐ LƯỢNG")],
  [5, cell("")], [6, cell("12", "n")], [7, cell("")],
]);
const freshFoodScan = runtime.findHeaders(new Map([[1, freshFoodHeader], [2, freshFoodData]]));
assert.equal(freshFoodScan.mappings.length, 1, "A data cell labelled SỐ LƯỢNG under ĐƠN VỊ must not be mistaken for another header.");
assert.equal(freshFoodScan.unsupportedRows.length, 0, "Ordinary product rows must not become unsupported header diagnostics.");
assert.equal(freshFoodScan.mappings[0].barcodeColumn, 2, "BARCODE remains preferred over CODE.");
assert.equal(freshFoodScan.mappings[0].codeColumn, 1);
assert.equal(freshFoodScan.mappings[0].productNameColumn, 3);
assert.equal(freshFoodScan.mappings[0].quantityColumn, 7, "TỔNG is the primary quantity field.");
assert.deepEqual(freshFoodScan.mappings[0].quantitySumColumns, [5, 6], "Detail columns are fallback-only when TỔNG is blank.");
const generalStyles = { numberFormats: new Map([[0, "General"], [1, "0.00"]]) };
assert.equal(runtime.resolveQuantityCell(new Map([
  [7, cell("", "n")], [6, cell("12", "n")], [5, cell("", "n")],
]), freshFoodScan.mappings[0], generalStyles).value, "12", "A blank TỔNG falls back to the available location quantity.");
assert.equal(runtime.resolveQuantityCell(new Map([
  [7, cell("", "n")], [6, cell("10.5", "n")], [5, cell("2.25", "n")],
]), freshFoodScan.mappings[0], generalStyles).value, "12.75", "A blank TỔNG falls back to KHO + QUẦY.");
assert.equal(runtime.resolveQuantityCell(new Map([
  [7, cell("54", "n")], [6, cell("12", "n")], [5, cell("42", "n")],
]), freshFoodScan.mappings[0], generalStyles).value, "54", "TỔNG wins when detail values are also populated.");

// A legacy standalone quantity column remains the last fallback when TỔNG and location details are blank.
const totalWithLegacyScan = runtime.findHeaders(new Map([[1, new Map([
  [0, cell("BARCODE")], [1, cell("SỐ LƯỢNG")], [2, cell("KHO")], [3, cell("QUẦY")], [4, cell("TỔNG")],
])]]));
assert.equal(runtime.resolveQuantityCell(new Map([
  [0, cell("SKU-01")], [1, cell("17", "n")], [2, cell("", "n")], [3, cell("", "n")], [4, cell("", "n")],
]), totalWithLegacyScan.mappings[0], generalStyles).value, "17", "Legacy quantity remains available if all newer total/detail fields are blank.");

// Without TỔNG, both location columns are summed; one blank detail is treated as zero.
const locationOnlyScan = runtime.findHeaders(new Map([[1, new Map([
  [0, cell("STT")], [1, cell("CODE")], [2, cell("DESCRIPTION")],
  [3, cell("KHO")], [4, cell("QUẦY")],
])]]));
assert.deepEqual(locationOnlyScan.mappings[0].quantitySumColumns, [3, 4]);
assert.equal(runtime.resolveQuantityCell(new Map([
  [3, cell("2.25", "n")], [4, cell("10.5", "n")],
]), locationOnlyScan.mappings[0], generalStyles).value, "12.75");
assert.equal(runtime.resolveQuantityCell(new Map([
  [3, cell("", "n")], [4, cell("10.5", "n")],
]), locationOnlyScan.mappings[0], generalStyles).value, "10.5");
assert.equal(runtime.resolveQuantityCell(new Map([
  [3, cell("", "n")], [4, cell("", "n")],
]), locationOnlyScan.mappings[0], generalStyles), undefined, "Both blank detail cells remain a missing quantity.");
assert.equal(runtime.resolveQuantityCell(new Map([
  [3, cell("1.20", "n", 1)], [4, cell("2.30", "n", 1)],
]), locationOnlyScan.mappings[0], generalStyles).value, "3.50", "Addition preserves the Excel 0.00 display precision.");
assert.equal(runtime.addDecimalStrings("999999999999999.99", "0.02"), "1000000000000000.01", "Addition must not use floating-point arithmetic.");

// One location column remains valid on its own.
const shelfOnlyScan = runtime.findHeaders(new Map([[1, new Map([[0, cell("CODE")], [1, cell("QUẦY")]])]]));
assert.equal(shelfOnlyScan.mappings[0].quantityColumn, 1);
assert.equal(shelfOnlyScan.mappings[0].quantitySumColumns, undefined);
const warehouseOnlyScan = runtime.findHeaders(new Map([[1, new Map([[0, cell("CODE")], [1, cell("KHO")]])]]));
assert.equal(warehouseOnlyScan.mappings[0].quantityColumn, 1);

// Legacy standalone quantity headers remain supported and keep their prior priority.
const legacyQuantityScan = runtime.findHeaders(new Map([[1, new Map([
  [0, cell("BARCODE")], [1, cell("SỐ LƯỢNG")],
])]]));
assert.equal(legacyQuantityScan.mappings[0].quantityColumn, 1);
assert.equal(legacyQuantityScan.mappings[0].quantitySumColumns, undefined);
const codeAndTillScan = runtime.findHeaders(new Map([[22, new Map([
  [1, { value: "CODE", type: "s", styleIndex: 0 }],
  [2, { value: "TILLCODE", type: "s", styleIndex: 0 }],
  [4, { value: "KẾT QUẢ THỰC TẾ", type: "s", styleIndex: 0 }],
])]]));
assert.equal(codeAndTillScan.mappings[0].codeColumn, 1);
assert.equal(codeAndTillScan.mappings[0].tillCodeColumn, 2);

const productNameScan = runtime.findHeaders(new Map([[30, new Map([
  [0, { value: 'BARCODE', type: 's', styleIndex: 0 }],
  [1, { value: 'TEN', type: 's', styleIndex: 0 }],
  [2, { value: 'QUANTITY', type: 's', styleIndex: 0 }],
])]]));
assert.equal(productNameScan.mappings[0].productNameColumn, 1, 'Optional TEN column must be recognized.');


assert.throws(() => runtime.findHeaders(new Map([[8, new Map([
  [1, { value: "MÃ HÀNG NỘI BỘ", type: "s", styleIndex: 0 }],
  [3, { value: "THỰC TẾ (KG)", type: "s", styleIndex: 0 }],
])]])), /Không nhận diện được cặp cột/);

// BARCODE wins when present; GOLDCODE is the row-level fallback for materials without a sales barcode.
const widths = new Map();
// Barcode source precedence: BARCODE -> CODE -> GOLDCODE -> TILLCODE -> legacy MÃ VẠCH.
assert.deepEqual(runtime.resolveBarcode(cell("8936000829285"), cell("CODE1"), cell("GOLD1"), cell("TILL1"), undefined, widths),
  { barcode: "8936000829285", source: "BARCODE" });
assert.deepEqual(runtime.resolveBarcode(cell(""), cell("CODE1"), cell("GOLD1"), cell("TILL1"), undefined, widths),
  { barcode: "CODE1", source: "CODE" });
assert.deepEqual(runtime.resolveBarcode(undefined, undefined, cell("GOLD1"), cell("TILL1"), undefined, widths),
  { barcode: "GOLD1", source: "GOLDCODE" });
assert.deepEqual(runtime.resolveBarcode(undefined, undefined, undefined, cell("TILL1"), undefined, widths),
  { barcode: "TILL1", source: "TILLCODE" });
assert.deepEqual(runtime.resolveBarcode(undefined, undefined, undefined, undefined, cell("*089686011036*"), widths),
  { barcode: "*089686011036*", source: "MÃ VẠCH" });
assert.equal(runtime.rowIssues("", "19.236").length, 1);
assert.equal(runtime.rowIssues("MAT001", "19.236").length, 0);

const rowWithQuantity = { barcode: "A001", quantity: "12", issues: [], sourceRow: 2, barcodeSource: "BARCODE" };
const rowWithoutQuantity = { barcode: "A002", quantity: "", issues: ["Thiếu kết quả thực tế."], sourceRow: 3, barcodeSource: "BARCODE" };
const partitioned = runtime.partitionRowsByQuantity([rowWithQuantity, rowWithoutQuantity]);
assert.deepEqual(partitioned.rows, [rowWithQuantity], "Only rows with a supplied actual quantity remain in the export dataset.");
assert.deepEqual(partitioned.excludedRows, [rowWithoutQuantity], "Missing-result rows remain recoverable outside the export dataset.");
assert.equal(runtime.partitionRowsByQuantity([]).excludedRows.length, 0);
const exportWithoutMissingQuantity = runtime.buildStocktakeOutput("E001", "BT01", partitioned.rows, new Date(2026, 10, 10, 9, 8, 7));
assert.match(exportWithoutMissingQuantity, /ARTICLE,A001,12/);
assert.doesNotMatch(exportWithoutMissingQuantity, /A002/, "Excluded rows must not enter the generated TXT payload.");

// Numeric barcode cells respect simple Excel zero-padding masks.
assert.equal(runtime.formatBarcode({ value: "89686011036", type: "n", styleIndex: 7 }, new Map([[7, 12]])), "089686011036");
assert.equal(runtime.formatBarcode({ value: "0089686011036", type: "s", styleIndex: 0 }, new Map()), "0089686011036");

// Same zone can collect different source table layouts; file name contains the zone only.
assert.deepEqual(runtime.resolveZoneCode("Sheet1", new Map([[1, new Map([[5, { value: "540", type: "n", styleIndex: 0 }]])]]), 4), "540");
assert.equal(runtime.buildZoneFileName("BT01"), "BT01.txt");
assert.equal(runtime.buildZoneFileName("540"), "540.txt");
const output = runtime.buildStocktakeOutput("E001", "BT01", [
  { barcode: "089686011036", quantity: "19.236", sourceRow: 5, sourceSheet: "BT01", barcodeSource: "BARCODE", issues: [] },
], new Date(2026, 10, 10, 9, 8, 7));
assert.match(output, /^NHAN VIEN,E001,2026\/11\/10,09:08:07\r\nADRESSE,BT,01\r\n/);
assert.match(output, /ARTICLE,089686011036,19\.236/);
assert.doesNotMatch(output, /productName|TÊN SẢN PHẨM/, 'Product names must never alter the Stocktake TXT payload.');

const source = (name, fingerprint) => ({ name, fingerprint, size: 100, lastModified: 1 });
const importedRow = (barcode, sourceFileName, sourceRow) => ({
  barcode, quantity: "1", sourceRow, sourceSheet: "BT01", sourceFileName, sourceFileId: sourceFileName.slice(0, 8),
  barcodeSource: "BARCODE", issues: [],
});
const zone = (zoneCode, rows) => ({
  zoneCode, prefix: "BT", number: zoneCode.slice(2), sheetName: zoneCode,
  rows, content: "", fileName: zoneCode + ".txt",
});
const sessionBase = {
  sourceFileName: "base.xlsx", sourceFiles: [source("base.xlsx", "base-hash")],
  importedAt: "2026-11-10T09:00:00.000Z",
  zones: [zone("BT01", [importedRow("BASE", "base.xlsx", 1)])],
  warnings: [], blockingIssues: [],
};
const sessionA = {
  sourceFileName: "a.xlsx", sourceFiles: [source("a.xlsx", "a-hash")],
  importedAt: "2026-11-10T10:00:00.000Z",
  zones: [zone("BT01", [importedRow("A1", "a.xlsx", 2), importedRow("A2", "a.xlsx", 3)]),
    zone("BT02", [importedRow("A3", "a.xlsx", 4)])],
  warnings: [], blockingIssues: [],
};
const sessionB = {
  sourceFileName: "b.xlsx", sourceFiles: [source("b.xlsx", "b-hash")],
  importedAt: "2026-11-10T10:01:00.000Z",
  zones: [zone("BT01", [importedRow("A1", "b.xlsx", 5)])],
  warnings: [], blockingIssues: [],
};
assert.deepEqual(sessionRuntime.detectStocktakeImportConflicts(sessionBase, [sessionA, sessionB]), [
  { zoneCode: "BT01", existingRows: 1, incomingRows: 3, duplicateWithinBatch: true },
]);
const mergedSession = sessionRuntime.mergeStocktakeImportSession(sessionBase, [sessionA, sessionB], "E001", true);
assert.equal(mergedSession.importedAt, sessionBase.importedAt, "Appending files must preserve the session timestamp.");
assert.deepEqual(mergedSession.zones.map((item) => item.zoneCode), ["BT01", "BT02"]);
assert.deepEqual(mergedSession.zones[0].rows.map((row) => row.barcode), ["BASE", "A1", "A2", "A1"]);
assert.equal(mergedSession.zones[0].rows[1].sourceFileName, "a.xlsx");
assert.equal(mergedSession.zones[0].rows[3].sourceFileName, "b.xlsx");
assert.equal(mergedSession.zones[0].rows[1].sourceFileId, "a.xlsx".slice(0, 8));
assert.equal(mergedSession.zones[0].rows.length, 4, "Merge must preserve every row and duplicate occurrence.");

const excludedSourceRow = importedRow("MISSING-QTY", "excluded.xlsx", 7);
excludedSourceRow.quantity = "";
const incomingExcludedSession = {
  ...sessionA,
  zones: [{ ...sessionA.zones[0], excludedRows: [excludedSourceRow] }],
};
const mergedExcludedSession = sessionRuntime.mergeStocktakeImportSession(
  sessionBase, [incomingExcludedSession], "E001", true,
);
assert.equal(mergedExcludedSession.zones[0].excludedRows.length, 1, "Appending a workbook must retain its excluded source rows.");
assert.equal(mergedExcludedSession.zones[0].excludedRows[0].barcode, "MISSING-QTY");
assert.equal(mergedExcludedSession.zones[0].rows.length, 3, "Excluded rows must never enter the TXT export row collection.");
assert.equal(mergedSession.sourceFiles.length, 3);
assert.match(mergedSession.warnings.join(" "), /Đã gộp 2 dòng bổ sung vào vùng BT01/);
assert.match(mergedSession.warnings.join(" "), /Đã gộp 1 dòng bổ sung vào vùng BT01/);
assert.ok(mergedSession.zones[0].content.includes("NHAN VIEN,E001,2026/11/10,09:00:00"));
const skippedSession = sessionRuntime.mergeStocktakeImportSession(sessionBase, [sessionA, sessionB], "E001", false);
assert.deepEqual(skippedSession.zones[0].rows.map((row) => row.barcode), ["BASE"]);
assert.deepEqual(skippedSession.zones[1].rows.map((row) => row.barcode), ["A3"]);
assert.match(skippedSession.warnings.join(" "), /Đã bỏ qua 2 dòng bổ sung của vùng BT01/);
assert.match(skippedSession.warnings.join(" "), /Đã bỏ qua 1 dòng bổ sung của vùng BT01/);


assert.match(parser, /xl\/workbook\.xml/);
assert.match(parser, /xl\/_rels\/workbook\.xml\.rels/);
assert.match(parser, /blockingIssues\.push/);
assert.match(parser, /crypto\.subtle\.digest/);
assert.match(parser, /sourceFileName: file\.name/);
assert.match(parser, /sourceFileId: fingerprint\.slice\(0, 16\)/);
assert.match(parser, /productNameColumn/);
assert.match(parser, /productName, quantity/);
assert.match(parser, /zonesByCode\.get\(zoneCode\)/);
assert.match(parser, /fileName: buildZoneFileName\(zoneCode\)/);
assert.doesNotMatch(parser, /fetch\s*\(/, "The offline parser must not make network requests.");
assert.match(combined, /saveActiveZone/);
assert.match(combined, /function getRowIssues/);
assert.match(combined, /multiple/);
assert.match(combined, /knownFingerprints/);
assert.match(combined, /batchFingerprints/);
assert.match(combined, /readOnly/);
assert.match(combined, /setSelectionRange/);
assert.match(combined, /stopPropagation/);
assert.match(combined, /navigator\.clipboard/);
assert.equal((combined.match(/disabled={busy \|\| !outputReady}/g) ?? []).length, 2, "Copy and TXT export actions must both be locked while another write is pending.");
assert.match(combined, /textarea ref={outputTextareaRef}/);
assert.match(combined, /activeZone\.content/);
assert.match(combined, /navigator\.clipboard\.writeText\(activeZone\.content\)/);
assert.match(combined, /downloadText\(zone\.fileName, zone\.content\)/);
assert.match(combined, /zip\.file\(zone\.fileName, zone\.content\)/);
assert.doesNotMatch(combined, /document\.getSelection|selectAll/);
assert.match(combined, /stocktake-import-editor-layer/);
assert.match(combined, /stocktake-import-preview-screen/);
assert.doesNotMatch(combined, /stocktake-import-output-details/, "TXT preview must be a dedicated view, not an inline disclosure.");
assert.match(combined, /stocktake-import-table-toolbar/);
assert.match(combined, /historyPersisted/);
assert.match(combined, /noticeTone/);
assert.match(combined, /stocktake-import-inline-feedback/);
assert.doesNotMatch(combined, /stocktake-import-feedback is-/);
assert.match(combined, /noticeTone === 'warning'/);
assert.match(combined, /setTimeout\(\(\) => setNotice\(''\), 2600\)/);
assert.match(combined, /stocktake-import-import-actions/);
assert.match(combined, /stocktake-import-add-file/);
assert.match(combined, /stocktake-import-new-session/);
assert.match(presentation, /onClick=\{actions\.onCopyOutput\}/);
assert.match(presentation, /onClick=\{\(\) => actions\.onExportZone\(selectedZone\)\}/);
assert.doesNotMatch(combined, /stocktake-import-notice is-/);
assert.match(combined, /busyAction/);
assert.match(combined, /Xem TXT/);
assert.doesNotMatch(combined, /zoneLayer|setZoneLayer/, "Editor and TXT preview must share one workspace instead of switching layers.");
assert.match(combined, /handleFiles/);
assert.match(combined, /confirmPendingImport/);
assert.match(combined, /sameNameDifferentContent/);
assert.match(combined, /zoneConflicts/);
assert.match(combined, /Tạo phiên mới/);
assert.match(combined, /sourceFileName/);
assert.match(combined, /sourceFileId/);
assert.match(combined, /updateRow/);
assert.match(combined, /Chỉnh sửa/);
assert.match(combined, /Lưu thay đổi/);
assert.match(combined, /countUniqueProductCodes/);
assert.match(combined, /activeZoneHasProductNames/);
assert.match(combined, /stocktake-import-zip-compact/);
assert.match(combined, /stocktake-import-content/);
assert.match(combined, /zoneActionStates/);
assert.match(combined, /hadUnsavedChanges/);
assert.match(combined, /result\.blockingIssues\.length > 0/);
assert.match(combined, /isDirty \|\| !historyPersisted/);
assert.match(combined, /Đã sao chép/);
assert.match(combined, /Đã tải TXT/);
assert.match(combined, /Đã xuất ZIP/);
assert.match(combined, /PAGE_SIZE = 100/);
assert.match(combined, /blockingIssues\.length/);
assert.doesNotMatch(combined, /slice\(0,\s*80\)/);
assert.match(store, /retailos-stocktake-import/);
assert.match(store, /rows: zone\.rows/);
assert.match(store, /excludedRowCount: result\.zones\.reduce/);
assert.match(store, /excludedRows: \(zone\.excludedRows \?\? \[\]\)\.map/);
assert.match(store, /sourceFiles/);
assert.match(sessionService, /detectStocktakeImportConflicts/);
assert.match(sessionService, /mergeStocktakeImportSession/);
assert.match(sessionService, /countUniqueProductCodes/);
assert.match(sessionService, /skippedZoneWarnings/);
assert.match(sessionService, /sourceFileName: sourceFiles.length/);
assert.match(store, /blockingIssues: \[\.\.\.result\.blockingIssues\]/);
assert.doesNotMatch(store, /retailos-module-data|retailos-stocktake['"]/);
assert.ok(registry.includes("export type { RetailModuleId } from '../../shared/domain/retailModule'"));
assert.ok(workflowIdentity.includes("export type RetailModuleId = typeof RETAIL_MODULE_IDS[number]"));
assert.ok(registry.includes("title: 'Xuất file'"));
assert.ok(registry.includes("workStatus: 'in-progress'"));
assert.ok(registry.includes("workStatus?: 'planned' | 'in-progress' | 'paused' | 'operational' | 'maintenance'"));
assert.doesNotMatch(registry, /ModuleDataId/, "Workflow identity must not depend on snapshot identity.");
assert.equal(snapshotService.includes("stocktake-import"), false, "The local workflow must not enter snapshot synchronization.");
assert.match(styles, /grid-template-columns:210px minmax\(0,1fr\)/);
assert.match(styles, /stocktake-import-output-textarea/);
assert.match(styles, /stocktake-import-preview-actions/);
assert.match(styles, /stocktake-import-preview-screen/);
assert.match(styles, /stocktake-import-zip-compact/);
assert.match(styles, /stocktake-import-metric-unit/);
assert.match(styles, /height: min\(96dvh, 1120px\)/);
assert.match(styles, /stocktake-import-workspace-enter/);
assert.match(styles, /stocktake-import-state/);
assert.match(styles, /stocktake-import-state\.is-invalid/);
assert.match(styles, /stocktake-import-inline-feedback/);
assert.match(styles, /stocktake-import-export-footer/);
assert.match(styles, /stocktake-import-import-actions/);
assert.doesNotMatch(styles, /stocktake-import-zone-layer-panel|stocktake-import-output-layer/);
assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
assert.match(styles, /@media \(max-width:640px\)/);

assert.match(component, /import StocktakeImportPresentation/);
assert.doesNotMatch(component, /stocktake-import\.css|stocktake-import-backdrop/);
assert.doesNotMatch(presentation, /parseStocktakeWorkbook|stocktakeImportStore\./);
assert.match(presentation, /import '\.\/stocktake-import\.css'/);
assert.match(presentation, /stocktake-import-backdrop/);
assert.match(component, /registerPwaUpdateBlocker/);
assert.match(component, /notifyPwaUpdateSafetyChanged/);

console.log("Stocktake import parser accuracy, conflict/persistence contracts and presentation ownership tests passed.");
