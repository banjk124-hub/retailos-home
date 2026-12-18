import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const parserSource = fs.readFileSync('src/features/seasonal/hamper/displayPriceParser.ts', 'utf8');
const parserJs = ts.transpileModule(parserSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const parserModule = { exports: {} };
vm.runInNewContext(parserJs, { module: parserModule, exports: parserModule.exports });

const source = fs.readFileSync('src/features/seasonal/hamper/displayProductSearch.ts', 'utf8');
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const module = { exports: {} };
vm.runInNewContext(javascript, {
  module,
  exports: module.exports,
  require: () => parserModule.exports,
});
const { searchDisplayProducts } = module.exports;

const rows = [
  { id: 'exact-barcode', name: 'Nước giặt OMO Matic', barcode: '8936039018315', goldcode: '000123', source: 'Hóa mỹ phẩm', information: '', regularPriceRaw: '120.000', displayPrice: { raw: '' } },
  { id: 'similar-name', name: 'Nước giặt OMO Matic cửa trước', barcode: '8936039018322', goldcode: '000124', source: 'Hóa mỹ phẩm', information: '', regularPriceRaw: '120.000', displayPrice: { raw: '' } },
  { id: 'fuzzy-name', name: 'Nước giặt OMO Mtaic túi', barcode: '8936039018339', goldcode: '000125', source: 'Hóa mỹ phẩm', information: '', regularPriceRaw: '120.000', displayPrice: { raw: '' } },
  { id: 'other', name: 'Bánh mì sandwich', barcode: '8930000000000', goldcode: '000126', source: 'Thực phẩm', information: '', regularPriceRaw: '20.000', displayPrice: { raw: '' } },
];

assert.equal(searchDisplayProducts(rows, '8936039018315')[0]?.id, 'exact-barcode');
assert.equal(searchDisplayProducts(rows, 'OMO Matic')[0]?.id, 'exact-barcode');
assert.equal(searchDisplayProducts(rows, 'OMO Matic').some((row) => row.id === 'fuzzy-name'), false);
assert.ok(searchDisplayProducts(rows, 'nuoc giat OMO Matic tui').some((row) => row.id === 'fuzzy-name'));
assert.equal(searchDisplayProducts(rows, '8936039018316').some((row) => row.id === 'exact-barcode'), false);
assert.equal(searchDisplayProducts(rows, 'sandwich').map((row) => row.id).join(','), 'other');
assert.equal(searchDisplayProducts(rows, 'khong co san pham').length, 0);

console.log('Hamper Display search ranking fixtures passed.');
