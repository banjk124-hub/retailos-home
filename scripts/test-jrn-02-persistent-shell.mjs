import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const shell = read('../src/platform/shell/AuthenticatedAppShell.tsx');
const context = read('../src/platform/shell/shellNavigationContext.tsx');
const home = read('../src/features/home/HomeScreen.tsx');
const desktopNav = read('../src/shared/navigation/DesktopShellNavigation.css');
const mobileNav = read('../src/shared/navigation/MobileShellNavigation.css');
const presentation = read('../src/platform/shell/AuthenticatedShellPresentationRoot.tsx');

assert.match(shell, /<ShellNavigationProvider>/);
assert.match(shell, /<AuthenticatedShellPresentationRoot platform=\{platform\}>/);
assert.match(shell, /<PersistentShellNavigation platform=\{platform\} \/>/);
assert.match(shell, /<JourneyControllerProvider>/);
assert.match(shell, /<ActivePageHost/);
assert.doesNotMatch(shell, /<HomeScreen/);
assert.doesNotMatch(shell, /<ShellNavigation\s/);

assert.match(context, /createContext<ContextValue \| null>/);
assert.match(context, /register: \(owner: string, config: NavigationConfig, identity: JourneyPageIdentity\)/);
assert.match(context, /new Map\(current\)\.set\(identity\.instanceId, \{ owner, config, identity \}\)/);
assert.match(context, /current\.get\(instanceId\)/);
assert.match(context, /registration\?\.owner !== owner/);
assert.match(context, /useJourneyPageIdentity\(\)/);
assert.match(context, /export function PersistentShellNavigation/);
assert.match(context, /context\?\.registrations\.get\(activePageInstanceId\)/);
assert.match(context, /<ShellNavigation \{\.\.\.registration\.config\} platform=\{platform\} \/>/);

assert.match(home, /useShellNavigationRegistration\('home'/);
assert.doesNotMatch(home, /<ShellNavigation\s/);
assert.doesNotMatch(home, /HomePresentationRoot/);
assert.match(home, /const shellNavigationItems = useMemo/);

assert.match(desktopNav, /position: fixed/);
assert.match(desktopNav, /inset: 0 auto 0 0/);
assert.match(mobileNav, /bottom: max\(8px, env\(safe-area-inset-bottom\)\)/);
assert.match(presentation, /authenticated-shell-root--\$\{platform\}/);
assert.match(presentation, /data-retailos-shell-platform=\{platform\}/);
assert.doesNotMatch(shell, /<HomePresentationRoot/);

console.log('JRN-02 persistent Shell navigation ownership contract tests passed.');
