import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

async function loadTsModule(path) {
  const source = fs.readFileSync(path, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const moduleUrl = 'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64');
  return import(moduleUrl);
}
const pricing = await loadTsModule('src/features/seasonal/hamper/hamperPricing.ts');
const seasonal = await loadTsModule('src/features/seasonal/data/seasonalCatalogCache.ts');
const parseCatalog = (data) => pricing.toHamperProducts(seasonal.parseSeasonalCatalogRows(data));

const clear = pricing.parseDisplayedPrice('CLEAR: 19.000đ');
assert.equal(clear.valid, true);
assert.equal(clear.appliedPrice, 19000);
assert.equal(clear.regularPrice, null);
assert.equal(clear.promotionLabel, 'CLEAR');
assert.equal(clear.savingAmount, 0);

const spot = pricing.parseDisplayedPrice('SPOT: 104.000đ\nTHƯỜNG: 108.000đ');
assert.equal(spot.valid, true);
assert.equal(spot.appliedPrice, 104000);
assert.equal(spot.regularPrice, 108000);
assert.equal(spot.savingAmount, 4000);
assert.equal(spot.savingPercent, 3.7);
assert.equal(spot.promotionLabel, 'SPOT');

const the1 = pricing.parseDisplayedPrice('THE1: 103.500đ\nTHƯỜNG: 136.500đ');
assert.equal(the1.appliedPrice, 103500);
assert.equal(the1.regularPrice, 136500);
assert.equal(the1.savingAmount, 33000);
assert.equal(the1.savingPercent, 24.2);
assert.equal(the1.promotionLabel, 'THE1');

assert.equal(pricing.parseDisplayedPrice('SPOT: 104.000đ\nCLEAR: 108.000đ').valid, false);
assert.equal(pricing.parseDisplayedPrice('THƯỜNG: không rõ').valid, false);
assert.equal(seasonal.parseSeasonalStock('0'), 0);
assert.equal(seasonal.parseSeasonalStock('7'), 7);
assert.equal(seasonal.parseSeasonalStock('1.250'), 1250);
assert.equal(seasonal.parseSeasonalStock('7.5'), null);
assert.equal(
  pricing.formatHamperMoney(103500),
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(103500),
);
assert.equal(
  pricing.formatHamperSnapshotDate('20261212'),
  new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date('2026-12-12')),
);
assert.equal(pricing.formatHamperSnapshotDate(''), 'chưa rõ ngày');

const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
const products = parseCatalog([
  headers,
  ['KHO', '00001726', 'BƠ LẠT ANCHOR 200G', '8930000000001', '35', 136500, '', '', 'https://images.example/anchor.jpg', '', 'THE1: 103.500đ\nTHƯỜNG: 136.500đ'],
  ['KHO', '00301288', 'B.PHAN XO 2M', '8930000000002', '7', 9000, '', '', '', '', 'CLEAR: 19.000đ'],
]);
assert.equal(products.length, 2);
const duplicateGoldcodeRows = parseCatalog([
  headers,
  ['KHO', '000123', 'Dòng nguồn A', '0893000000001', 5, 10000, '', '', '', '', 'THƯỜNG: 10.000đ'],
  ['KHO', '000123', 'Dòng nguồn B', '0893000000002', 2, 12000, '', '', '', '', 'THƯỜNG: 12.000đ'],
]);
assert.equal(duplicateGoldcodeRows.length, 2);
assert.deepEqual(duplicateGoldcodeRows.map((product) => product.name), ['Dòng nguồn A', 'Dòng nguồn B']);
assert.deepEqual(duplicateGoldcodeRows.map((product) => product.barcode), ['0893000000001', '0893000000002']);
assert.deepEqual(duplicateGoldcodeRows.map((product) => product.catalogIdentityMode), ['goldcode-barcode', 'goldcode-barcode']);
assert.notEqual(duplicateGoldcodeRows[0].catalogRowId, duplicateGoldcodeRows[1].catalogRowId);
assert.equal(pricing.resolveHamperDraftProduct({
  goldcode: '000123', barcode: '0893000000002', catalogIdentityMode: 'goldcode-barcode',
}, duplicateGoldcodeRows)?.name, 'Dòng nguồn B');
assert.equal(pricing.resolveHamperDraftProduct({
  goldcode: '000123', barcode: '0893000000009', catalogIdentityMode: 'goldcode-barcode',
}, duplicateGoldcodeRows), null);
const uniqueGoldcodeRows = parseCatalog([
  headers,
  ['KHO', '000123', 'Dòng duy nhất sau thay đổi barcode', '0893000000099', 4, 11000, '', '', '', '', 'THƯỜNG: 11.000đ'],
]);
assert.equal(pricing.resolveHamperDraftProduct({
  goldcode: '000123', barcode: '0893000000001', catalogIdentityMode: 'goldcode',
}, uniqueGoldcodeRows)?.barcode, '0893000000099');
assert.equal(pricing.resolveHamperDraftProduct({
  goldcode: '000123', barcode: '0893000000001', catalogIdentityMode: 'goldcode-barcode',
}, uniqueGoldcodeRows)?.barcode, '0893000000099');
const ambiguousPairRows = parseCatalog([
  headers,
  ['KHO', '000124', 'Dòng barcode lặp A', '0893000000010', 2, 10000, '', '', '', '', 'THƯỜNG: 10.000đ'],
  ['KHO', '000124', 'Dòng barcode lặp B', '0893000000010', 3, 12000, '', '', '', '', 'THƯỜNG: 12.000đ'],
]);
assert.equal(ambiguousPairRows.every((product) => product.catalogIdentityAmbiguous), true);
assert.equal(pricing.resolveHamperDraftProduct({
  goldcode: '000124', barcode: '0893000000010', catalogIdentityMode: 'goldcode-barcode',
}, ambiguousPairRows), null);
assert.equal(products[0].goldcode, '00001726');
assert.equal(products[0].stock, 35);
assert.equal(products[0].price.appliedPrice, 103500);
assert.match(products[0].searchText, /anchor/);
assert.equal(products[1].price.appliedPrice, 19000);
assert.equal(products[1].price.regularPrice, null);
assert.equal(pricing.searchHamperProducts(products, '8930000000001')[0].goldcode, '00001726');
assert.equal(pricing.searchHamperProducts(products, '00301288')[0].goldcode, '00301288');
assert.equal(pricing.searchHamperProducts(products, 'anchor')[0].goldcode, '00001726');

assert.throws(() => parseCatalog([['GOLDCODE'], ['0001']]), /không khớp hợp đồng/);
assert.throws(() => parseCatalog([headers, ['KHO']]), /không đủ 11 cột/);

console.log('Tết Hamper pricing and TỒN GIÁ contract tests passed.');
