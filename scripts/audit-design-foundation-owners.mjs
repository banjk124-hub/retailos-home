import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';

const sourceFiles = [];
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (['.css', '.ts', '.tsx'].includes(extname(path))) sourceFiles.push(path);
  }
}
walk('src');
sourceFiles.sort();

const ledger = new Map();
const add = (token, kind, path, source, offset, value = undefined) => {
  const line = source.slice(0, offset).split('\n').length;
  if (!ledger.has(token)) ledger.set(token, { token, declarations: [], cssConsumers: [], runtimeAssignments: [] });
  ledger.get(token)[kind].push({ path: path.replaceAll('\\', '/'), line, ...(value === undefined ? {} : { value: value.trim() }) });
};

for (const path of sourceFiles) {
  const source = readFileSync(path, 'utf8');
  for (const match of source.matchAll(/(--[a-z][a-z0-9-]+)\s*:\s*([^;{}]+);/gi)) {
    add(match[1], 'declarations', path, source, match.index, match[2]);
  }
  for (const match of source.matchAll(/var\(\s*(--[a-z][a-z0-9-]+)/gi)) {
    add(match[1], 'cssConsumers', path, source, match.index);
  }
  const assignmentPatterns = [
    /\.setProperty\(\s*['"`](--[a-z][a-z0-9-]+)/gi,
    /['"`](--[a-z][a-z0-9-]+)['"`]\s*:/gi,
    /\bstyle\s*:\s*\{[^}]*?['"`](--[a-z][a-z0-9-]+)['"`]\s*:/gis,
  ];
  for (const pattern of assignmentPatterns) {
    for (const match of source.matchAll(pattern)) {
      add(match[1], 'runtimeAssignments', path, source, match.index);
    }
  }
}

const entries = [...ledger.values()].sort((a, b) => a.token.localeCompare(b.token));
const summary = {
  generatedAt: new Date().toISOString(),
  scope: 'src/**/*.css, src/**/*.ts, src/**/*.tsx',
  sourceFileCount: sourceFiles.length,
  tokenCount: entries.length,
  declarationCount: entries.reduce((sum, item) => sum + item.declarations.length, 0),
  cssConsumerCount: entries.reduce((sum, item) => sum + item.cssConsumers.length, 0),
  runtimeAssignmentCount: entries.reduce((sum, item) => sum + item.runtimeAssignments.length, 0),
  declarationsWithoutDetectedConsumer: entries.filter((item) => item.declarations.length && !item.cssConsumers.length).map((item) => item.token),
  consumersWithoutLocalDeclarationOrDetectedAssignment: entries.filter((item) => !item.declarations.length && item.cssConsumers.length && !item.runtimeAssignments.length).map((item) => item.token),
  limitation: 'Static line-level discovery, not a semantic CSS/TypeScript AST. Custom-property inheritance, computed cascade, dynamic key construction, generated CSS and assignments outside src are not inferred. A missing match is a review item, never proof that a token is dead.',
  tokens: entries,
};

mkdirSync('audit-evidence', { recursive: true });
writeFileSync('audit-evidence/ds-03a-token-owner-ledger.json', JSON.stringify(summary, null, 2) + '\n');
console.log('DS-03A token owner ledger: ' + summary.tokenCount + ' tokens; ' + summary.declarationCount + ' declarations; ' + summary.cssConsumerCount + ' CSS consumers; ' + summary.runtimeAssignmentCount + ' runtime assignment candidates.');
console.log('Unconsumed declaration candidates: ' + summary.declarationsWithoutDetectedConsumer.length + '; unresolved consumer candidates: ' + summary.consumersWithoutLocalDeclarationOrDetectedAssignment.length + '.');
