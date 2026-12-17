import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

async function loadTsModule(path) {
  const source = fs.readFileSync(path, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));
}

const seasonal = await loadTsModule('src/features/seasonal/data/seasonalCatalogCache.ts');
const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
const parsed = seasonal.parseSeasonalCatalogRows([
  headers,
  ['KHO', '000123', 'Sản phẩm A', '0893000000001', '5', 12000, '', '', '', '', 'THƯỜNG: 12.000đ'],
  ['KHO', '000124', 'Sản phẩm B', '0893000000002', '0', 15000, '', '', '', '', 'THƯỜNG: 15.000đ'],
]);
assert.equal(parsed.length, 2);
assert.equal(parsed[0].goldcode, '000123');
assert.equal(parsed[0].barcode, '0893000000001');
assert.equal(parsed[0].sourceColumns.length, 11);
assert.equal(parsed[1].stock, 0);
const duplicateGoldcodes = seasonal.parseSeasonalCatalogRows([
  headers,
  ['KHO', '000777', 'Dòng A', '0893777000001', '2', 10000, '', '', '', '', 'THƯỜNG: 10.000đ'],
  ['KHO', '000777', 'Dòng B', '0893777000002', '3', 11000, '', '', '', '', 'THƯỜNG: 11.000đ'],
]);
assert.equal(duplicateGoldcodes.length, 2);
assert.deepEqual(duplicateGoldcodes.map((row) => row.identityMode), ['goldcode-barcode', 'goldcode-barcode']);
assert.notEqual(duplicateGoldcodes[0].rowId, duplicateGoldcodes[1].rowId);
const ambiguousPair = seasonal.parseSeasonalCatalogRows([
  headers,
  ['KHO', '000888', 'Dòng trùng A', '0893888000001', '2', 10000, '', '', '', '', 'THƯỜNG: 10.000đ'],
  ['KHO', '000888', 'Dòng trùng B', '0893888000001', '3', 11000, '', '', '', '', 'THƯỜNG: 11.000đ'],
]);
assert.equal(ambiguousPair.every((row) => row.identityAmbiguous), true);
assert.throws(() => seasonal.parseSeasonalCatalogRows([['GOLDCODE'], ['0001']]));
assert.throws(() => seasonal.parseSeasonalCatalogRows([headers, ['KHO', '0001']]));
const sync = fs.readFileSync('src/features/seasonal/data/seasonalCatalogSync.ts', 'utf8');
const app = fs.readFileSync('src/App.tsx', 'utf8');
assert.match(sync, /startSharedDatasetConsumer/);
assert.match(sync, /commitSeasonalCatalogCache/);
assert.match(sync, /SEASONAL_CATALOG_DATASET_ID/);
assert.match(app, /startSeasonalCatalogSync/);
assert.doesNotMatch(app, /Hamper/i);
console.log('Seasonal catalog parsing, row identity and cache-consumer contracts passed.');
