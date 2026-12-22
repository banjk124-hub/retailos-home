import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync('src/features/seasonal/hamper/displayPriceParser.ts', 'utf8');
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const module = { exports: {} };
vm.runInNewContext(javascript, { module, exports: module.exports });
const { DISPLAY_PRICE_PARSER_VERSION, normalizeDisplaySearch, parseDisplayPrice } = module.exports;

assert.equal(DISPLAY_PRICE_PARSER_VERSION, 7);
assert.equal(normalizeDisplaySearch('Đường Phố Bánh Mì'), 'duong pho banh mi');

const fixtures = [
  { raw: 'THƯỜNG: 15.100đ', expected: 15100 },
  { raw: 'CLEAR: 19.000đ', expected: 19000 },
  { raw: 'SPOT: 10.900đ\nTHƯỜNG: 13.900đ', expected: 10900 },
  { raw: 'THE1: 167.000đ\nTHƯỜNG: 242.000đ', expected: 167000 },
  { raw: 'SPOT: 255.000đ - Mua 1 tặng 1\nTHƯỜNG: 266.700đ', expected: 266700, note: 'Mua 1 tặng 1' },
  { raw: 'SPOT: combo lô 2 _35000 tặng 1 bánh mì Baguette 400g\nTHƯỜNG: 19.900đ', expected: 19900, note: 'combo lô 2' },
  { raw: 'THE1: Mua 1 tặng 1\nTHƯỜNG: 140.200đ', expected: 140200, note: 'Mua 1 tặng 1' },
  { raw: 'SPOT: Combo 2 - 82k\nTHƯỜNG: 51.000đ', expected: 51000, note: 'Combo 2 - 82k' },
  { raw: 'SPOT: Mua 1 tặng 1', regular: '12.900', expected: 12900, note: 'Mua 1 tặng 1' },
  { raw: 'SPOT: 10.900đ - áp dụng cho thành viên', regular: '13.900', expected: 13900, note: 'áp dụng cho thành viên' },
  { raw: 'SPOT: 10.900đ - chỉ áp dụng khi mua từ 2 sản phẩm', regular: '13.900', expected: 13900, note: 'áp dụng khi mua' },
  { raw: 'SPOT: 10.900đ - đồng giá cho thành viên', regular: '13.900', expected: 13900, note: 'đồng giá' },
  { raw: 'SPOT: 10.900đ - điều kiện áp dụng theo đơn hàng', regular: '13.900', expected: 13900, note: 'điều kiện' },
  { raw: 'SPOT: 10.900đ\nTHE1: 9.900đ\nTHƯỜNG: 15.100đ', expected: 15100, note: 'SPOT:' },
  { raw: 'SPOT: Combo 2 - 82k', expected: null, note: 'Combo 2 - 82k' },
  { raw: 'SPOT: 10.900đ', regular: '13.900', expected: 10900, discount: 22 },
  { raw: 'SPOT: 10.900đ\nTHƯỜNG: 13.900đ', expected: 10900, discount: 22 },
  { raw: 'SPOT: 10.900đ - chỉ áp dụng khi mua từ 2 sản phẩm\nTHƯỜNG: 13.900đ', expected: 13900, note: 'chỉ áp dụng', discount: null },
  { raw: 'SPOT: 10.900đ / 12.900đ\nTHƯỜNG: 15.100đ', expected: 15100, note: 'SPOT:', discount: null },
  { raw: '', regular: '13.900đ', expected: 13900 },
  { raw: '', regular: 'Giá 13.900đ (tham khảo)', expected: null },
  { raw: 'CLEAR: 19.000đ', regular: '25.000', expected: 19000, discount: null },
];

for (const fixture of fixtures) {
  const result = parseDisplayPrice(fixture.raw, fixture.regular ?? '');
  assert.equal(result.raw, fixture.raw, 'raw source text must be preserved');
  assert.equal(result.effectiveUnitPrice, fixture.expected, fixture.raw);
  assert.equal(result.status, fixture.expected === null ? 'unresolved' : 'resolved', fixture.raw);
  assert.equal(result.parserVersion, DISPLAY_PRICE_PARSER_VERSION);
  if (fixture.note) assert.ok(result.promotionNote?.includes(fixture.note), fixture.raw);
  const expectedTags = [...fixture.raw.matchAll(/^\s*(spot|the\s*1|the1|ctkm|khuyến\s*mãi|clear)\s*[:\-]?/gim)]
    .map(([, label]) => label.replace(/\s+/g, '').toLocaleUpperCase('vi'))
    .map((label) => label === 'KHUYẾNMÃI' ? 'KHUYẾN MÃI' : label);
  assert.deepEqual(Array.from(result.programTags), [...new Set(expectedTags)], fixture.raw + ' program tags');
  if ('discount' in fixture) assert.equal(result.discountPercentage, fixture.discount, fixture.raw);
}

console.log('Hamper Display price parser fixtures passed:', fixtures.length);
