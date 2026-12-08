import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const journey = read('../src/platform/journey/journey.types.ts');
const registry = read('../src/platform/journey/journeyPageRegistry.tsx');
const host = read('../src/platform/journey/ActivePageHost.tsx');
const home = read('../src/features/home/HomeScreen.tsx');
const launchers = read('../src/features/home/components/SeasonalLaunchers.tsx');
const launcherCss = read('../src/features/home/components/seasonalLaunchers.css');
const tet = read('../src/features/seasonal/TetSeasonalPage.tsx');
const midAutumn = read('../src/features/seasonal/MidAutumnSeasonalPage.tsx');
const pageBaseCss = read('../src/features/seasonal/seasonalPageBase.css');
const tetCss = read('../src/features/seasonal/tetSeasonalPage.css');
const midAutumnCss = read('../src/features/seasonal/midAutumnSeasonalPage.css');
const moduleRegistry = read('../src/features/home/moduleRegistry.ts');
const retailModule = read('../src/shared/domain/retailModule.ts');
const preflight = read('./preflight.mjs');

assert.match(journey, /\| \{ kind: 'seasonal'; seasonalId: 'tet' \| 'mid-autumn' \}/);
assert.match(journey, /seasonal:\$\{'tet' \| 'mid-autumn'\}/);
assert.match(journey, /if \(destination\.kind === 'seasonal'\) return `seasonal:\$\{destination\.seasonalId\}`/);
assert.match(registry, /lazy\(\(\) => import\('\.\.\/\.\.\/features\/seasonal\/TetSeasonalPage'\)\)/);
assert.match(registry, /lazy\(\(\) => import\('\.\.\/\.\.\/features\/seasonal\/MidAutumnSeasonalPage'\)\)/);
assert.match(registry, /if \(destination\.kind === 'seasonal'\) return Boolean\(SEASONAL_PAGES\[destination\.seasonalId\]\)/);
assert.match(registry, /if \(destination\.kind === 'seasonal'\) return SEASONAL_PAGES\[destination\.seasonalId\]/);
assert.match(host, /pending\.target\.kind !== 'home'/);

assert.match(home, /import \{ SeasonalLaunchers \} from '\.\/components\/SeasonalLaunchers'/);
assert.match(home, /const launchSeasonalPage = useCallback/);
assert.match(home, /destination: \{ kind: 'seasonal', seasonalId \}/);
assert.match(home, /homeReturnContext: homeContext/);
assert.match(home, /<SeasonalLaunchers onOpen=/);
assert.equal((home.match(/<SeasonalLaunchers onOpen=/g) ?? []).length, 1);
assert.match(launchers, /onOpen\('tet'\)/);
assert.match(launchers, /onOpen\('mid-autumn'\)/);
assert.match(launchers, /aria-labelledby="seasonal-launchers-title"/);
assert.match(launcherCss, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
assert.match(launcherCss, /@media \(max-width: 360px\)/);
assert.match(launcherCss, /prefers-reduced-motion: reduce/);

for (const [page, owner, destination] of [
  [tet, 'seasonal-tet', 'tet'],
  [midAutumn, 'seasonal-mid-autumn', 'mid-autumn'],
]) {
  assert.ok(page.includes("useShellNavigationRegistration('" + owner + "'"));
  assert.match(page, /journey\.dispatch\(\{ kind: 'popToHome' \}\)/);
  assert.ok(page.includes("activeId: '" + destination + "'"));
  if (destination === 'mid-autumn') {
    assert.match(page, /Không gian đã được tích hợp/);
    assert.match(page, /Cấu trúc dữ liệu, quy trình và giao diện nghiệp vụ sẽ được bổ sung theo đặc tả vận hành/);
  }
}
assert.match(tet, /getCachedSnapshotDatasets/);
assert.match(tet, /SNAPSHOT_DATASET_IDS/);
assert.match(tet, /SHARED LOCAL CACHE/);
assert.match(tet, /import '\.\/seasonalPageBase\.css'/);
assert.match(midAutumn, /import '\.\/seasonalPageBase\.css'/);
assert.match(pageBaseCss, /@media\(max-width:900px\)/);
assert.match(tet, /seasonal-page--tet/);
assert.match(midAutumn, /seasonal-page--mid-autumn/);
assert.match(tetCss, /#7C252B/);
assert.match(midAutumnCss, /#182A4A/);

// Seasonal destinations deliberately do not become generic RetailModule entries.
assert.doesNotMatch(moduleRegistry, /seasonal|mid-autumn|tet/i);
assert.doesNotMatch(retailModule, /seasonal|mid-autumn|tet/i);
assert.match(preflight, /test-seasonal-destinations\.mjs/);

console.log('Seasonal Home launchers, independent Page resolvers, Journey handoff and theme-isolation contracts passed.');
