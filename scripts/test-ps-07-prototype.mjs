import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../docs/prototypes/ps-07/index.html', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../docs/prototypes/ps-07/README.md', import.meta.url), 'utf8');

const checks = [
  ['single-file HTML document', /<!doctype html>/i.test(html) && /<html lang="vi">/.test(html)],
  ['responsive viewport metadata', /name="viewport"/.test(html)],
  ['four comparable design variants', ['quiet', 'contextual', 'editorial', 'command'].every((name) => html.includes(name))],
  ['Home, Library, Import and Login routes', ['home', 'library', 'import', 'login'].every((name) => html.includes(name))],
  ['Desktop rail and Mobile dock navigation', html.includes('railnav') && html.includes('bottomnav')],
  ['Home notice and module discovery', html.includes('Đồng bộ dữ liệu') && html.includes('Truy cập nhanh')],
  ['Library search interaction', html.includes('filterLibrary(this.value)')],
  ['Import zone, editable quantities and save feedback', html.includes('setZone(') && html.includes('toggleEdit()') && html.includes('saveImport()')],
  ['Login validation and identity handoff simulation', html.includes('loginDemo()') && html.includes('employee')],
  ['direct Login scene entry', html.includes('Login scene') && html.includes("go('login')")],
  ['Settings and Update Center regression probe', html.includes('openSettings()') && html.includes('updateDemo()')],
  ['safe demo boundary: no real authentication, persistence or activation', html.includes('không xác thực tài khoản') && html.includes('Activation bị vô hiệu trong prototype')],
  ['reduced-motion support', html.includes('prefers-reduced-motion:reduce')],
  ['keyboard focus visibility', html.includes(':focus-visible')],
  ['no external scripts, stylesheets or network imports', !/<script[^>]+src=|<link[^>]+href=|@import\s|https?:\/\//i.test(html)],
  ['prototype remains outside production source tree', !html.includes('/src/') && !html.includes('from \'react\'')],
  ['README documents local open and verification limits', readme.includes('python3 -m http.server') && readme.includes('Automated Chromium verification') && readme.includes('verification limits')],
];

let failed = 0;
for (const [name, pass] of checks) {
  process.stdout.write((pass ? 'PASS' : 'FAIL') + '  ' + name + '\n');
  if (!pass) failed += 1;
}
assert.equal(failed, 0, failed + ' PS-07 prototype contract check(s) failed.');
process.stdout.write('PASS  ' + checks.length + ' PS-07 prototype contract checks\n');
