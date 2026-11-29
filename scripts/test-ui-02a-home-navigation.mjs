import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('../src/features/home/HomeScreen.tsx', import.meta.url), 'utf8');
const hook = readFileSync(new URL('../src/features/home/hooks/useHomeNavigation.ts', import.meta.url), 'utf8');

assert.match(home, /useHomeNavigation\(/);
assert.doesNotMatch(home, /activeNavRef|scrollSaveTimer|syncActiveSection|saveHomeUiState/);
assert.match(hook, /addEventListener\('scroll'/);
assert.match(hook, /addEventListener\('pagehide'/);
assert.match(hook, /removeEventListener\('scroll'/);
assert.match(hook, /useLayoutEffect\(\(\) => \{[\s\S]*?if \(!isPageActive \|\| hasRestoredInitialState\.current\) return;[\s\S]*?hasRestoredInitialState\.current = true;[\s\S]*?window\.scrollTo\(\{ top: initialState\.scrollY, behavior: 'auto' \}\);[\s\S]*?\}, \[initialState, isPageActive\]\)/);
assert.doesNotMatch(hook, /if \(initialState\.scrollY > 0\)/, 'Home activation must also reset scroll when the saved position is zero');
assert.match(hook, /setTimeout\([\s\S]*?140\)/);
assert.match(hook, /prefersReducedMotion \? 'auto' : 'smooth'/);
assert.match(hook, /onOpenSettings\(\)/);
assert.match(hook, /if \(!isPageActive\) return;[\s\S]*?saveHomeUiState\(\{ activeNav, search: searchRef\.current, scrollY: window\.scrollY \}\)/);

console.log('UI-02A Home navigation ownership contract tests passed.');
